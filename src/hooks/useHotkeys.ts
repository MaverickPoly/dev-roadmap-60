import { useEffect } from "react";
import { matchPath, useLocation, useNavigate } from "react-router-dom";
import { TABS } from "../components/Header";
import { N } from "../data";

/** t = today, ←/→ = previous/next day, / = focus search, 1-6 = tabs. */
export function useHotkeys() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.metaKey || e.ctrlKey || e.altKey) return;
      const m = matchPath("/day/:n", pathname);
      const day = m ? Number(m.params.n) : null;
      if (e.key === "t") navigate("/");
      else if (e.key === "ArrowLeft" && day && day > 1) navigate(`/day/${day - 1}`);
      else if (e.key === "ArrowRight" && day && day < N) navigate(`/day/${day + 1}`);
      else if (e.key === "/") {
        const q = document.getElementById("plan-q") ?? document.getElementById("res-q");
        if (q) { e.preventDefault(); q.focus(); }
      } else if (/^[1-6]$/.test(e.key)) navigate(TABS[Number(e.key) - 1][0]);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [navigate, pathname]);
}
