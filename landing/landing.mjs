const price = document.querySelector("#sample-price");
const customerPrice = document.querySelector("#menu-price");
const decrease = document.querySelector("#price-down");
const increase = document.querySelector("#price-up");
const feedback = document.querySelector("#price-feedback");
const transfer = document.querySelector(".transfer");
const showcase = document.querySelector(".showcase");
const receipt = document.querySelector(".receipt");
const customerMenu = document.querySelector(".customer-menu");
const replay = document.querySelector(".replay-handoff");
const ticket = document.querySelector(".price-ticket");
const minimum = 0;
const maximum = 99999;
const step = 50;
const instructions = feedback.textContent;
let cents = parsePrice(price.value);
let priceAnimation;
let transferAnimation;
let ticketAnimation;

function parsePrice(value) {
  if (!/^(?:\d{1,3}(?:\.\d{0,2})?|\.\d{1,2})$/.test(value.trim())) return null;
  return Math.round(Number(value) * 100);
}

function dollars(amountInCents) {
  return (amountInCents / 100).toFixed(2);
}

function setFeedback(isValid) {
  const message = isValid ? instructions : "Enter 0–999.99 in USD.";
  if (feedback.textContent !== message) feedback.textContent = message;
  price.setAttribute("aria-invalid", String(!isValid));
}

function updateButtons() {
  decrease.setAttribute("aria-disabled", String(cents === minimum));
  increase.setAttribute("aria-disabled", String(cents === maximum));
}

function landPrice(value) {
  if (customerPrice.value !== value) customerPrice.value = value;
  priceAnimation = customerPrice.animate?.(
    [
      { backgroundColor: "#ffcd62", transform: "translateY(2px) scale(.96)" },
      { backgroundColor: "#ffcd62", transform: "translateY(-3px) scale(1.08)", offset: .32 },
      { backgroundColor: "#f0dfbc", transform: "none" },
    ],
    { duration: 360, easing: "cubic-bezier(.24,.77,.23,1)" },
  );
}

function handoff(isReplay = false) {
  const value = `US$${dollars(cents)}`;
  priceAnimation?.cancel();
  transferAnimation?.cancel();
  ticketAnimation?.cancel();
  ticketAnimation = null;
  if (!isReplay && customerPrice.value === value) {
    ticket.hidden = true;
    return;
  }
  if (!ticket.animate) {
    landPrice(value);
    return;
  }

  for (const paper of [receipt, customerMenu]) {
    for (const animation of paper.getAnimations?.() ?? []) animation.finish();
  }
  ticket.textContent = value;
  ticket.hidden = false;

  const stage = showcase.getBoundingClientRect();
  const origin = price.getBoundingClientRect();
  const destination = customerPrice.getBoundingClientRect();
  const ticketBounds = ticket.getBoundingClientRect();
  const left = stage.left + showcase.clientLeft + ticketBounds.width / 2;
  const top = stage.top + showcase.clientTop + ticketBounds.height / 2;
  const startX = origin.left + origin.width / 2 - left;
  const startY = origin.top + origin.height / 2 - top;
  const endX = destination.left + destination.width / 2 - left;
  const endY = destination.top + destination.height / 2 - top;
  const middleX = (startX + endX) / 2;
  const middleY = Math.min(startY, endY) - Math.min(stage.height * .13, 57);

  const flight = ticket.animate([
    { transform: `translate(${startX}px, ${startY}px) rotate(-10deg) scale(.73)` },
    { transform: `translate(${middleX}px, ${middleY}px) rotate(12deg) scale(1.08)`, offset: .48 },
    { transform: `translate(${endX}px, ${endY}px) rotate(0) scale(.85)` },
  ], { duration: 650, easing: "cubic-bezier(.32,.03,.22,1)", fill: "both" });
  ticketAnimation = flight;
  flight.finished.then(() => {
    if (ticketAnimation !== flight) return;
    ticket.hidden = true;
    ticketAnimation = null;
    flight.cancel();
    landPrice(value);
  }, () => {});

  transferAnimation = transfer.animate?.(
    [
      { transform: "translate(-50%, -50%) translateX(-5px)", boxShadow: "0 0 0 0 #ffcd62a6" },
      { transform: "translate(-50%, -50%) translateX(10px)", boxShadow: "0 0 0 7px #ffcd623b", offset: .45 },
      { transform: "translate(-50%, -50%)", boxShadow: "2px 3px 0 #19244890" },
    ],
    { delay: 135, duration: 470, easing: "cubic-bezier(.24,.77,.23,1)" },
  );
}

function publishPrice(nextPrice) {
  if (nextPrice === cents) return;
  cents = nextPrice;
  updateButtons();
  handoff();
}

function stepPrice(delta) {
  const nextPrice = Math.min(maximum, Math.max(minimum, cents + delta));
  if (nextPrice === cents) return;
  price.value = dollars(nextPrice);
  setFeedback(true);
  publishPrice(nextPrice);
}

price.addEventListener("input", () => {
  const nextPrice = parsePrice(price.value);
  if (nextPrice === null) {
    if (price.value) setFeedback(false);
    else setFeedback(true);
    return;
  }
  setFeedback(true);
  publishPrice(nextPrice);
});

price.addEventListener("blur", () => {
  if (!price.value.trim()) setFeedback(false);
  if (parsePrice(price.value) !== null) price.value = dollars(cents);
});
decrease.addEventListener("click", () => stepPrice(-step));
increase.addEventListener("click", () => stepPrice(step));
receipt.addEventListener("focusin", event => {
  for (const animation of event.currentTarget.getAnimations?.() ?? []) animation.finish();
}, { once: true });

updateButtons();
document.querySelector("#sample-static").hidden = true;
document.querySelector("#sample-controls").hidden = false;
replay.hidden = false;
replay.addEventListener("click", () => handoff(true));

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("data-arrived");
      observer.unobserve(entry.target);
    }
  }, { threshold: .16 });
  for (const section of document.querySelectorAll("[data-product-reveal]")) {
    observer.observe(section);
  }
}
