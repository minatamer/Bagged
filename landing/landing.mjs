const price = document.querySelector("#sample-price");
const customerPrice = document.querySelector("#menu-price");
const decrease = document.querySelector("#price-down");
const increase = document.querySelector("#price-up");
const feedback = document.querySelector("#price-feedback");
const transfer = document.querySelector(".transfer");
const minimum = 0;
const maximum = 99999;
const step = 50;
const instructions = feedback.textContent;
let cents = parsePrice(price.value);
let priceAnimation;
let transferAnimation;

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

function publishPrice(nextPrice) {
  if (nextPrice === cents) return;
  cents = nextPrice;
  customerPrice.value = `US$${dollars(cents)}`;
  updateButtons();

  priceAnimation?.cancel();
  priceAnimation = customerPrice.animate?.(
    [{ backgroundColor: "#ffcd62", transform: "translateY(-3px)" }, { backgroundColor: "#f0dfbc", transform: "translateY(0)" }],
    { duration: 430, easing: "cubic-bezier(.2,.8,.3,1)" },
  );
  transferAnimation?.cancel();
  transferAnimation = transfer.animate?.(
    [{ transform: "translate(-50%, -50%) translateX(-4px)" }, { transform: "translate(-50%, -50%) translateX(4px)", offset: .45 }, { transform: "translate(-50%, -50%)" }],
    { duration: 370, easing: "ease-out" },
  );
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

updateButtons();
document.querySelector("#sample-static").hidden = true;
document.querySelector("#sample-controls").hidden = false;
