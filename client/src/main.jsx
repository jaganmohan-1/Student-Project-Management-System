import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import "./auth.css";
import "./project.css";
import "./tasks.css";
import "./people.css";
import "./overview.css";
import "./project-detail.css";
import "./faculty.css";
import "./settings.css";
import "./header-popovers.css";
import "./student-review.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
