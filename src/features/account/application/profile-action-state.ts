export type ProfileActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
};

export const initialProfileActionState: ProfileActionState = {
  ok: false,
  message: "",
};
