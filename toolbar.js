const systemTheme = matchMedia("(prefers-color-scheme: dark)")
const root = document.documentElement
function setTheme(theme) {
  root.dataset.theme = theme
  const button = document.querySelector("#appearance")
  if (button) {
    button.title = theme === "dark" ? "Use light mode" : "Use dark mode"
    button.setAttribute("aria-label", button.title)
  }
}
let preference
try { preference = localStorage.getItem("udos-theme") } catch {}
if (!["light","dark"].includes(preference)) preference = null
setTheme(preference || (systemTheme.matches ? "dark" : "light"))
systemTheme.addEventListener("change", () => {
  if (!preference) setTheme(systemTheme.matches ? "dark" : "light")
})
document.addEventListener("DOMContentLoaded", () => {
  const button = document.querySelector("#appearance")
  setTheme(root.dataset.theme)
  button.hidden = false
  button.addEventListener("click", () => {
    preference = root.dataset.theme === "dark" ? "light" : "dark"
    setTheme(preference)
    try { localStorage.setItem("udos-theme", preference) } catch {}
  })
})
