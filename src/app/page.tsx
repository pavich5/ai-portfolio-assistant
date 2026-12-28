"use client";

import { AiConnectProvider } from "@tensorpass/aiconnect-react";
import { useState } from "react";

import { getClient } from "@/assistant/wallet";
import { Assistant } from "@/components/Assistant";

export default function Home() {
  const [client] = useState(getClient);
  return (
    <AiConnectProvider client={client}>
      <Assistant />
    </AiConnectProvider>
  );
}
