"use client";

import { useState } from "react";
import { BackgroundPaths } from "@/components/ui/background-paths";
import { Dashboard } from "@/components/dashboard/dashboard";

export default function Home() {
  const [entered, setEntered] = useState(false);

  if (!entered) {
    return (
      <BackgroundPaths
        title="study.sh"
        buttonText="Open Dashboard"
        onButtonClick={() => setEntered(true)}
      />
    );
  }

  return <Dashboard />;
}
