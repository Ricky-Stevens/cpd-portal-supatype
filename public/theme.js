try {
  const { state } = JSON.parse(localStorage.getItem("cpd-ui"));
  if (state.theme === "light") document.documentElement.classList.remove("dark");
} catch {
  // No saved theme, or storage is blocked: the dark theme applies.
}
