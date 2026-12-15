import { toast } from "sonner";

export function toastSuccess(message: string) {
  toast.success(message);
}

export function toastError(message: string) {
  toast.error(message);
}

export function toastInfo(message: string) {
  toast.message(message);
}

export function notifyAction(result: { error?: string; ok?: boolean }, successMsg: string) {
  if (result.error) {
    toast.error(result.error);
    return false;
  }
  toast.success(successMsg);
  return true;
}
