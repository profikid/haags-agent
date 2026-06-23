/* Haags Vertaler — main app logic */
(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);

  const input = $("#input");
  const output = $("#output");
  const inCounter = $("#in-counter");
  const outCounter = $("#out-counter");
  const ruleCount = $("#rule-count");

  const btnSample = $("#btn-sample");
  const btnClear = $("#btn-clear");
  const btnCopyOut = $("#btn-copy-out");
  const btnCopyOut2 = $("#btn-copy-out2");
  const btnSwap = $("#btn-swap");

  const SAMPLE =
    "De koffie is heet en het biertje is koud. ADO Den Haag speelt vandaag tegen FC De Haag. Ik houd van jou, goude vrouw!";

  // Build compiled rules with Unicode-aware \b.
  function compileRules() {
    const rewriter = window.HAAGS_REWRITE;
    if (!rewriter) {
      console.error("HAAGS_REWRITE not available");
      return [];
    }
    return (window.HAAGS_RULES || []).map(([re, repl]) => {
      const src = rewriter(re.source);
      const flags = re.flags.includes("u") ? re.flags : re.flags + "u";
      return [new RegExp(src, flags), repl];
    });
  }

  let RULES = [];
  try {
    RULES = compileRules();
  } catch (e) {
    console.error("Failed to compile rules", e);
  }

  if (ruleCount) {
    ruleCount.textContent = String(RULES.length);
  }

  // Translate a string using all rules in order. Inputs are immutable.
  // We use String.prototype.replace.call to avoid relying on RegExp.prototype.replace,
  // which is a recent addition (ES2024+) and not present in older runtimes / some test envs.
  function translate(input) {
    if (input == null) return "";
    if (typeof input !== "string") input = String(input);
    let s = input;
    const replace = String.prototype.replace;
    for (let i = 0; i < RULES.length; i++) {
      const rule = RULES[i];
      s = replace.call(s, rule[0], rule[1]);
    }
    return s;
  }

  // Debounce
  let pending = null;
  function update() {
    const text = input.value;
    inCounter.textContent = `${text.length} tekens`;
    if (pending != null) cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      pending = null;
      const t0 = performance.now();
      const out = translate(text);
      const dt = performance.now() - t0;
      output.value = out;
      outCounter.textContent = `${out.length} tekens`;
      // subtle perf signal for huge inputs
      if (text.length > 1000 && dt > 100) {
        console.info(`Translated ${text.length} chars in ${dt.toFixed(0)}ms`);
      }
    });
  }

  input.addEventListener("input", update);

  btnSample.addEventListener("click", () => {
    input.value = SAMPLE;
    input.focus();
    update();
  });

  btnClear.addEventListener("click", () => {
    input.value = "";
    input.focus();
    update();
  });

  function showToast(msg) {
    let toast = document.querySelector(".toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 1600);
  }

  async function copyOutput() {
    const text = output.value;
    if (!text) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback: select + execCommand
        output.select();
        document.execCommand("copy");
        // deselect
        output.setSelectionRange(0, 0);
        output.blur();
      }
      showToast("Gekopieâhd naa klembord");
    } catch (e) {
      console.error("Copy failed", e);
      showToast("Kopieare mislukt");
    }
  }

  btnCopyOut.addEventListener("click", copyOutput);
  btnCopyOut2.addEventListener("click", copyOutput);

  btnSwap.addEventListener("click", () => {
    const v = output.value;
    if (!v) return;
    input.value = v;
    output.value = "";
    outCounter.textContent = "0 tekens";
    update();
    input.focus();
  });

  // Chip examples
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const s = chip.getAttribute("data-sample") || "";
      input.value = s;
      input.focus();
      update();
    });
  });

  // Ctrl/Cmd+Enter triggers copy
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      copyOutput();
    }
  });

  // Initial render — show the rule count and a friendly sample if input is empty.
  update();
  if (!input.value) {
    // Light demo: show sample, but don't commit it to user state unless they touch.
    input.value = SAMPLE;
    update();
    // And select it so first keystroke replaces
    input.focus();
    input.setSelectionRange(0, input.value.length);
  }
})();
