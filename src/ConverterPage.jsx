import { useEffect } from "react";

// The original converter is a standalone page in /public. Leave it outside
// the React SPA so its original markup, styling and interactions stay intact.
export function ConverterPage() {
  useEffect(() => {
    window.location.replace("/convert/index.html");
  }, []);

  return null;
}
