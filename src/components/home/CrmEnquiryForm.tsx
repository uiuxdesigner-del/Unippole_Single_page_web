"use client";

import { useEffect, useRef } from "react";

interface CrmEnquiryFormProps {
  title?: string;
  button?: string;
}

export default function CrmEnquiryForm({
  title = "Send us an enquiry",
  button = "Send enquiry",
}: CrmEnquiryFormProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = ref.current;

    // Run once (also safe in React Strict Mode).
    if (!box || box.querySelector("script")) return;

    const script = document.createElement("script");
    script.src = "https://crm-backend-xn9q.onrender.com/widget.js";
    script.async = true;
    script.setAttribute("data-form", "6b19451edb67670fe532a826");
    script.setAttribute("data-title", title);
    script.setAttribute("data-button", button);
    box.appendChild(script);

    // Clean up on unmount.
    return () => {
      box.innerHTML = "";
    };
  }, [title, button]);

  return <div ref={ref} className="crm-enquiry-form w-full max-w-[560px]" />;
}
