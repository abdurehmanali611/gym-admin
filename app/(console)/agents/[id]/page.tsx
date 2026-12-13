import ClientPage from "./client";

// Depends on the signed-in user (client-side token), so there is no static shell to validate.
export const instant = false;

export default function Page() {
  return <ClientPage />;
}
