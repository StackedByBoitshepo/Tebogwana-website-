// Asks a yes or no question on the page itself. Some phone browsers hide the
// built-in pop-up and answer "no" on their own, so saving looked broken.
export function askFirst(
  question: string,
  yes: string,
  no = "Cancel",
): Promise<boolean> {
  const box = document.createElement("dialog");
  if (!box.showModal) return Promise.resolve(window.confirm(question));
  box.className = "ask-first";
  box.setAttribute("aria-labelledby", "ask-first-question");
  const text = document.createElement("p");
  text.id = "ask-first-question";
  text.textContent = question;
  const actions = document.createElement("div");
  for (const [answer, words, look] of [
    ["no", no, "button-outline"],
    ["yes", yes, "button-navy"],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `button ${look}`;
    button.textContent = words;
    button.onclick = () => box.close(answer);
    actions.append(button);
  }
  box.append(text, actions);
  document.body.append(box);
  return new Promise((answered) => {
    box.onclose = () => {
      box.remove();
      answered(box.returnValue === "yes");
    };
    box.showModal();
  });
}
