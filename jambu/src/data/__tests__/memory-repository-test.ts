import { MemoryJambuRepository } from "@/data/memory-repository";
import { collections, currentUser, fixtureMeals, restaurants } from "@/data/fixtures/fixtures";
import { fixtureNotifications } from "@/data/fixtures/notifications";
import type { Dish, ReviewDraft } from "@/domain/jambu";
import { commentThreads } from "@/domain/comment-threads";

const dish: Dish = {
  id: "test-dish",
  name: "Prato de teste",
  imageUrl: "file:///local-example.jpg",
  rating: 3.5,
  price: null,
};
const place = restaurants[0]!;
const valid: ReviewDraft = {
  restaurantId: place.id,
  dishes: [dish],
  review: "Uma opinião específica.",
  choiceDishId: dish.id,
};
const createRepo = () =>
  new MemoryJambuRepository(fixtureMeals, currentUser, restaurants);

describe("MemoryJambuRepository", () => {
  it("publicação inválida não altera o repositório", async () => {
    const repo = createRepo();
    const before = repo.getSnapshot();
    await expect(repo.publish({ ...valid, dishes: [] })).rejects.toThrow();
    expect(repo.getSnapshot()).toBe(before);
  });

  it("publica no topo do feed com o autor atual e o selo", async () => {
    const repo = createRepo();
    const id = await repo.publish(valid);
    const created = repo.getSnapshot().meals[0]!;
    expect(created.id).toBe(id);
    expect(created.user.id).toBe(currentUser.id);
    expect(created.choiceDishId).toBe(dish.id);
  });

  it("comentário é aparado e conta no total", async () => {
    const repo = createRepo();
    const id = await repo.publish(valid);
    await repo.addComment(id, " Comentário local ");
    const meal = repo.getSnapshot().meals[0]!;
    expect(meal.comments[0]?.text).toBe("Comentário local");
    expect(meal.stats.commentsCount).toBe(1);
  });

  it("respostas apontam para o comentário pai; pai inexistente é recusado", async () => {
    const repo = createRepo();
    const id = await repo.publish(valid);
    await repo.addComment(id, "Primeiro");
    const parent = repo.getSnapshot().meals[0]!.comments[0]!;
    await repo.addComment(id, "Resposta", parent.id);
    expect(repo.getSnapshot().meals[0]!.comments[1]?.parentId).toBe(parent.id);

    const before = repo.getSnapshot();
    await expect(repo.addComment(id, "Não entra", "missing-parent")).rejects.toThrow();
    expect(repo.getSnapshot()).toBe(before);
  });

  it("responder a uma resposta grava o pai tocado, conta no total e cai na conversa da raiz", async () => {
    const repo = createRepo();
    const id = await repo.publish(valid);
    await repo.addComment(id, "Raiz");
    const root = repo.getSnapshot().meals[0]!.comments[0]!;
    await repo.addComment(id, "Resposta", root.id);
    const reply = repo.getSnapshot().meals[0]!.comments[1]!;
    await repo.addComment(id, "Resposta da resposta", reply.id);

    const meal = repo.getSnapshot().meals[0]!;
    expect(meal.comments[2]?.parentId).toBe(reply.id);
    expect(meal.stats.commentsCount).toBe(3);
    const threads = commentThreads(meal.comments);
    expect(threads).toHaveLength(1);
    expect(threads[0]!.replies.map((comment) => comment.text)).toEqual(["Resposta", "Resposta da resposta"]);
  });

  it("não apara o relato para não desalinhar as marcas", async () => {
    const repo = createRepo();
    await repo.publish({
      ...valid,
      review: " Prato de teste !",
      reviewMarks: [{ type: "dish", dishId: dish.id, start: 1, end: 15 }],
    });
    const meal = repo.getSnapshot().meals[0]!;
    expect(meal.review).toBe(" Prato de teste !");
    expect(meal.reviewMarks?.[0]).toMatchObject({ dishId: dish.id });
  });

  it("curtir soma 1 em likesCount e descurtir tira 1 (a tela só exibe o número)", async () => {
    const repo = createRepo();
    const target = repo.getSnapshot().meals[0]!;
    const likes = () => repo.getSnapshot().meals.find((m) => m.id === target.id)!.stats.likesCount;

    await repo.toggleLike(target.id);
    expect(repo.getSnapshot().likedIds).toContain(target.id);
    expect(likes()).toBe(target.stats.likesCount + 1);

    await repo.toggleLike(target.id);
    expect(repo.getSnapshot().likedIds).not.toContain(target.id);
    expect(likes()).toBe(target.stats.likesCount);
  });

  it("alternar duas vezes volta ao estado anterior e notifica", async () => {
    const repo = createRepo();
    const listener = jest.fn();
    const unsubscribe = repo.subscribe(listener);
    const before = repo.getSnapshot().savedRestaurantIds;
    await repo.toggleRestaurant(place.id);
    await repo.toggleRestaurant(place.id);
    // Mesmo conjunto (o restaurante re-salvo vai para o fim; a ordem não é o que se compara).
    expect([...repo.getSnapshot().savedRestaurantIds].sort()).toEqual([...before].sort());
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  describe("listas", () => {
    const withLists = () => new MemoryJambuRepository(fixtureMeals, currentUser, restaurants, collections);
    const newList = { title: "  Brunch de domingo ", description: "Sem pressa.", coverUrl: null, mealIds: ["meal-003", "meal-001"], restaurantIds: ["rest-varanda"] };

    it("cria a lista minha, com os itens na ordem escolhida, no topo", async () => {
      const repo = withLists();
      const id = await repo.createCollection(newList);
      const created = repo.getSnapshot().collections[0]!;
      expect(created).toMatchObject({
        id,
        title: "Brunch de domingo",
        description: "Sem pressa.",
        coverUrl: null,
        mealIds: ["meal-003", "meal-001"],
        restaurantIds: ["rest-varanda"],
      });
      expect(created.owner.id).toBe(currentUser.id);
    });

    it("nome inválido não cria nada", async () => {
      const repo = withLists();
      const before = repo.getSnapshot();
      await expect(repo.createCollection({ ...newList, title: " " })).rejects.toThrow();
      expect(repo.getSnapshot()).toBe(before);
    });

    it("adicionar põe os itens no fim e ignora o que já está na lista", async () => {
      const repo = withLists();
      await repo.addToCollection("collection-visita", { mealIds: ["meal-003", "meal-010"], restaurantIds: ["rest-shin"] });
      const list = repo.getSnapshot().collections.find((item) => item.id === "collection-visita")!;
      expect(list.mealIds).toEqual(["meal-001", "meal-003", "meal-008", "meal-010"]);
      expect(list.restaurantIds).toEqual(["rest-varanda", "rest-botanica", "rest-shin"]);
    });

    it("não deixa adicionar na lista de outra pessoa", async () => {
      const repo = withLists();
      const before = repo.getSnapshot();
      await expect(repo.addToCollection("collection-burgers", { mealIds: ["meal-010"], restaurantIds: [] })).rejects.toThrow();
      expect(repo.getSnapshot()).toBe(before);
    });
  });

  describe("notificações", () => {
    it("marcar como lidas deixa todas lidas e avisa quem escuta", async () => {
      const notes = fixtureNotifications(Date.now());
      const repo = new MemoryJambuRepository(fixtureMeals, currentUser, restaurants, [], notes);
      expect(repo.getSnapshot().notifications.some((item) => !item.read)).toBe(true);
      const listener = jest.fn();
      repo.subscribe(listener);
      await repo.markNotificationsRead();
      expect(repo.getSnapshot().notifications.every((item) => item.read)).toBe(true);
      expect(repo.getSnapshot().notifications).toHaveLength(notes.length);
      expect(listener).toHaveBeenCalled();
    });
  });
});
