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
    [
      { backgroundColor: "#f0dfbc", transform: "translateY(0)" },
      { backgroundColor: "#ffcd62", transform: "translateY(-7px) scale(1.12)", offset: .38 },
      { backgroundColor: "#f0dfbc", transform: "translateY(0)" },
    ],
    { delay: 95, duration: 585, easing: "cubic-bezier(.24,.77,.23,1)" },
  );
  transferAnimation?.cancel();
  transferAnimation = transfer.animate?.(
    [
      { transform: "translate(-50%, -50%) translateX(-5px)", boxShadow: "0 0 0 0 #ffcd62a6" },
      { transform: "translate(-50%, -50%) translateX(10px)", boxShadow: "0 0 0 7px #ffcd623b", offset: .45 },
      { transform: "translate(-50%, -50%)", boxShadow: "2px 3px 0 #19244890" },
    ],
    { duration: 470, easing: "cubic-bezier(.24,.77,.23,1)" },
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
price.closest(".receipt").addEventListener("focusin", event => {
  for (const animation of event.currentTarget.getAnimations?.() ?? []) animation.finish();
}, { once: true });

updateButtons();
document.querySelector("#sample-static").hidden = true;
document.querySelector("#sample-controls").hidden = false;

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in-view");
      observer.unobserve(entry.target);
    }
  }, { threshold: .16 });
  for (const section of document.querySelectorAll(".workflow-intro, .workflow-grid section, .closing-card img, .closing-copy h2")) {
    observer.observe(section);
  }
}
