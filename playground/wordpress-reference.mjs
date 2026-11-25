export function setWordPressReference(element, text) {
  const name = 'WordPress';
  const index = text.indexOf(name);
  if (index === -1) {
    element.textContent = text;
    return;
  }

  const reference = document.createElement('span');
  reference.className = 'wordpress-reference';
  reference.textContent = name;
  element.replaceChildren(text.slice(0, index), reference, text.slice(index + name.length));
}
