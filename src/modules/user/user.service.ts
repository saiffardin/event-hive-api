import type { User } from "./user.types.ts";

const getAllUsers = async (): Promise<User[]> => {
  return [
    {
      id: 1,
      name: "John Doe",
      email: "john@example.com",
    },
  ];
};

export const UserService = {
  getAllUsers,
};
