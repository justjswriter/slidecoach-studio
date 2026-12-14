import { storageKeys } from '../config/storageKeys'

export const tokenStorage = {
  get: () => localStorage.getItem(storageKeys.token),
  set: (token: string) => localStorage.setItem(storageKeys.token, token),
  clear: () => localStorage.removeItem(storageKeys.token),
}
