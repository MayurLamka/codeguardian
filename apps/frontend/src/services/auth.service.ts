
import api from "./api";

export interface User {
  id: string;
  name: string | null;
  email: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

interface RegisterResponse {
  success: boolean;
  message: string;
  user: User;
}

interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}

export const registerUser = async (data: RegisterData) => {
  const response = await api.post<RegisterResponse>(
    "/auth/register",
    data
  );

  return response.data;
};

export const loginUser = async (data: LoginData) => {
  const response = await api.post<LoginResponse>(
    "/auth/login",
    data
  );

  return response.data;
};
