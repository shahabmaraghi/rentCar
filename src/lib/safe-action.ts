import { createSafeActionClient } from "next-safe-action";

export class ActionError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
    this.name = "ActionError";
  }
}

export const actionClient = createSafeActionClient({
  handleServerError: (error) => {
    if (error instanceof ActionError || error instanceof Error) {
      return {
        error: error.message,
        statusCode: error instanceof ActionError ? error.statusCode : 500,
      };
    }
    return {
      error: "An unexpected error occurred",
      statusCode: 500,
    };
  },
});
