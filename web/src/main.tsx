import "@fontsource-variable/instrument-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/600.css";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { loadProject, saveProject, type Project } from "./project.ts";
import { Review } from "./Review.tsx";
import { Setup } from "./Setup.tsx";
import "./styles.css";

function App() {
  const [project, setProject] = useState(loadProject);
  useEffect(() => saveProject(project), [project]);
  return project ? (
    <Review project={project} onChange={setProject as (p: Project) => void} onClose={() => setProject(null)} />
  ) : (
    <Setup onReady={setProject} />
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
