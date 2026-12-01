// Seguidores e seguindo de exemplo. Nem as fixtures nem a API têm esses números ainda (P1-1);
// são fixos por pessoa para a tela de perfil não mudar a cada abertura. O "seguindo" do usuário
// atual não vem daqui: é quantas pessoas ele segue de verdade no app.
const stats: Record<string, { followers: number; following: number }> = {
  "usr-01": { followers: 312, following: 180 },
  "usr-02": { followers: 1284, following: 96 },
  "usr-03": { followers: 845, following: 210 },
  "usr-04": { followers: 2310, following: 140 },
  "usr-05": { followers: 97, following: 63 },
  "usr-06": { followers: 4021, following: 388 },
  "usr-07": { followers: 158, following: 77 },
  "usr-08": { followers: 612, following: 301 },
  "usr-09": { followers: 1903, following: 12 },
  "usr-10": { followers: 274, following: 199 },
  "usr-11": { followers: 533, following: 245 },
};

export function peopleStats(userId: string): { followers: number; following: number } {
  return stats[userId] ?? { followers: 0, following: 0 };
}
