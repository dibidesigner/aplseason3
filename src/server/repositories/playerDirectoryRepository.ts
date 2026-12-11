import "server-only";

import { readDevelopmentUserStore } from "@/server/repositories/developmentUserStore";

export interface PlayerDirectoryRecord {
  id: string; fullName: string; profileImage: string | null; battingStyle: string | null; bowlingStyle: string | null;
}

/** Player Management is intentionally not seeded or simulated in this phase. */
export interface PlayerDirectoryRepository {
  getPlayerById(playerId: string): Promise<PlayerDirectoryRecord | null>;
  searchPlayers(query: string): Promise<PlayerDirectoryRecord[]>;
}

export const developmentPlayerDirectory: PlayerDirectoryRepository = {
  async getPlayerById(playerId) {
    return readDevelopmentUserStore((store) => {
      const player = store.players.find((record) => record.id === playerId && record.deletedAt === null && record.playerStatus === "ACTIVE");
      return player ? { id: player.id, fullName: player.fullName, profileImage: player.profileImage, battingStyle: player.battingStyle, bowlingStyle: player.bowlingStyle } : null;
    });
  },
  async searchPlayers(query) {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return readDevelopmentUserStore((store) => store.players.filter((player) => player.deletedAt === null && player.playerStatus === "ACTIVE" && (!normalizedQuery || `${player.fullName} ${player.displayName} ${player.playerCode}`.toLocaleLowerCase().includes(normalizedQuery))).map((player) => ({ id: player.id, fullName: player.fullName, profileImage: player.profileImage, battingStyle: player.battingStyle, bowlingStyle: player.bowlingStyle })));
  },
};
