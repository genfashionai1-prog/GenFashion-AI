import { useMutation } from "@tanstack/react-query";

type LeadInput = {
  email: string;
  name?: string;
};

type LeadResponse = {
  message: string;
};

type ValidationError = {
  message?: string;
};

export function useCreateLead() {
  return useMutation<LeadResponse, Error, LeadInput>({
    mutationFn: async (data) => {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        if (res.status === 400) {
          const errorData = (await res.json()) as ValidationError;
          throw new Error(errorData.message || "Invalid email address");
        }
        throw new Error("Something went wrong. Please try again.");
      }

      const responseData = (await res.json()) as LeadResponse;
      return responseData;
    },
  });
}
