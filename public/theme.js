try {
  const { state } = JSON.parse(localStorage.getItem("cpd-ui-store"));
  if (state.theme === "dark") document.documentElement.classList.add("dark");
} catch {
  // No saved theme, or storage is blocked: the light theme applies.
}
