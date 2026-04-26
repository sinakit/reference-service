export interface IXAuthUser {
  fullName: string;
  id: number | string;
  roles: string[];
  myId?: string | null;
}
