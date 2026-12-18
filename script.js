const PHONE = "5511993591031";

const fetchJson = async (url) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-cache" });
    if (!response.ok) throw new Error("service_unavailable");
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
};

let coveragePromise;
const loadCoverage = () => {
  if (!coveragePromise) {
    coveragePromise = fetchJson("/cep-coverage.json").then(data => {
      if (!data.ceps || !Array.isArray(data.regions)) throw new Error("service_unavailable");
      return data;
    }).catch(error => { coveragePromise = null; throw error; });
  }
  return coveragePromise;
};
const isCampaign = document.body.dataset.pageType === "transport_2027";
let school = "";
const requestText = intro => {
  const year = isCampaign || school === "future" ? " para o ano letivo de 2027" : "";
  const stage = school === "future" ? "O estudante vai ingressar em 2027." : "O estudante já estuda nessa unidade.";
  return intro + year + " para o Colégio da Polícia Militar — Unidade Penha. " + stage +
    "\n\nBairro ou CEP de embarque:\nTurno (se já definido):\nSérie ou etapa escolar:\nPrevisão de início:";
};

const classifyCep = (cep, coverage) => {
  const code = coverage.ceps[cep];
  if (!code) return { category: "denied", serviceRegion: "" };

  const category = code.startsWith("c") ? "confirmed" : "possible";
  const serviceRegion = coverage.regions[Number(code.slice(1))] || "";
  return { category, serviceRegion };
};

const form = document.querySelector("#cep-form");
const input = document.querySelector("#cep-input");
const statusBox = document.querySelector("#cep-status");
const result = document.querySelector("#cep-result");
const resultLabel = document.querySelector("#result-label");
const neighborhood = document.querySelector("#result-neighborhood");
const address = document.querySelector("#result-address");
const resultMessage = document.querySelector("#result-message");
const whatsapp = document.querySelector("#result-whatsapp");
const resultIcon = document.querySelector("#result-icon");
const fallbackWhatsapp = document.querySelector("#cep-fallback-whatsapp");

const choice = document.querySelector("#school-choice");
const answer = document.querySelector("#school-answer");
const summary = document.querySelector("#school-summary");
const change = document.querySelector("#change-school");
const route = document.querySelector("#school-route");
const noCep = document.querySelector("#without-cep");
const allowed = () => school === "confirmed" || school === "future";
let revision = 0;

function resetResult() {
  for (const link of [whatsapp, fallbackWhatsapp, noCep]) {
    link.hidden = true;
    link.removeAttribute("href");
  }
  result.hidden = true;
  address.textContent = "";
  neighborhood.textContent = "";
  statusBox.textContent = "";
  delete whatsapp.dataset.coverageStatus;
  input.removeAttribute("aria-invalid");
  if (allowed() && !input.value) {
    noCep.href = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(
      requestText("Olá, Tia Cris! Estou sem o CEP e gostaria de consultar o embarque pelo bairro")
    );
    noCep.hidden = false;
  }
}

choice.hidden = false;
choice.addEventListener("click", event => {
  const selected = event.target.closest("button[data-school]")?.dataset.school;
  if (school || !["confirmed", "future", "outside"].includes(selected)) return;
  school = selected;
  choice.hidden = true;
  answer.hidden = false;
  summary.textContent = !allowed()
    ? "Agradecemos seu interesse! A Tia Cris atende somente alunos do Colégio da Polícia Militar — Unidade Penha. No momento, não atende outras escolas ou unidades."
    : school === "future" ? "Unidade Penha · Ingresso em 2027" : "Unidade Penha · Já estuda aqui";
  route.hidden = !allowed();
  input.value = "";
  resetResult();
  summary.focus();
  window.trackSiteEvent?.("school_" + school);
});

change.addEventListener("click", () => {
  ++revision;
  school = "";
  input.value = "";
  route.hidden = true;
  answer.hidden = true;
  choice.hidden = false;
  resetResult();
  setBusy(false);
  document.querySelector("#school-question").focus();
  window.trackSiteEvent?.("school_reset");
});

function setBusy(busy) {
  const submit = form.querySelector("button");
  input.disabled = submit.disabled = busy;
  if (busy) submit.setAttribute("aria-busy", "true");
  else submit.removeAttribute("aria-busy");
  submit.querySelector("span").textContent = busy ? "Consultando…" : "Consultar";
}

input.addEventListener("input", event => {
  const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
  event.target.value = digits.length > 5
    ? digits.slice(0, 5) + "-" + digits.slice(5)
    : digits;
  resetResult();
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!allowed() || form.querySelector("button").disabled) return;
  const active = ++revision;
  const cep = input.value.replace(/\D/g, "");
  resetResult();

  if (cep.length !== 8) {
    input.setAttribute("aria-invalid", "true");
    window.trackSiteEvent?.("cep_invalid", { error_type: "invalid_format" });
    statusBox.textContent = "Digite um CEP válido com 8 números.";
    input.focus();
    return;
  }

  setBusy(true);
  statusBox.textContent = "Consultando a região…";

  try {
    const [data, coverage] = await Promise.all([
      fetchJson(`https://viacep.com.br/ws/${cep}/json/`),
      loadCoverage()
    ]);
    if (active !== revision) return;
    if (data.erro) throw new Error("CEP não encontrado");

    const { category, serviceRegion } = classifyCep(cep, coverage);
    window.trackSiteEvent?.("cep_result", {
      coverage_status: category
    });
    whatsapp.dataset.coverageStatus = category;
    const fullAddress = [data.logradouro, data.bairro, data.localidade, data.uf]
      .filter(Boolean).join(" — ");

    result.classList.remove("confirmed", "possible", "denied");
    result.classList.add(category);
    neighborhood.textContent = data.bairro || "Bairro não informado";
    address.textContent = fullAddress;

    if (category === "confirmed") {
      resultLabel.textContent = "Região atendida";
      resultIcon.textContent = "✓";
      resultMessage.textContent = `Este CEP está na área de embarque para o Colégio da Polícia Militar — Unidade Penha${serviceRegion ? ` (${serviceRegion})` : ""}. Fale pelo WhatsApp, de segunda a sexta, das 9h às 19h, para confirmar turno e vaga.`;
      whatsapp.textContent = isCampaign || school === "future" ? "Pedir orçamento para 2027" : "Pedir orçamento pelo WhatsApp";
      whatsapp.href = `https://wa.me/${PHONE}?text=${encodeURIComponent(
        requestText("Olá, Tia Cris! Consultei a cobertura no site e gostaria de pedir um orçamento")
      )}`;
      whatsapp.hidden = false;
    } else if (category === "possible") {
      resultLabel.textContent = "Atendimento sob consulta";
      resultIcon.textContent = "!";
      resultMessage.textContent = `Este CEP está sob consulta${serviceRegion ? ` na região de ${serviceRegion}` : ""}. O embarque para a Unidade Penha depende do endereço, horário e disponibilidade da rota. Consulte a Tia Cris pelo WhatsApp.`;
      whatsapp.textContent = "Consultar disponibilidade no WhatsApp";
      whatsapp.href = `https://wa.me/${PHONE}?text=${encodeURIComponent(
        requestText("Olá, Tia Cris! Minha região está sob consulta e gostaria de verificar a disponibilidade")
      )}`;
      whatsapp.hidden = false;
    } else {
      resultLabel.textContent = "Região não atendida";
      resultIcon.textContent = "×";
      resultMessage.textContent = "Este CEP fica fora da rota para a Unidade Penha. Se digitou o número errado, confira o CEP de embarque e consulte novamente.";
      whatsapp.hidden = true;
      whatsapp.removeAttribute("href");
    }

    statusBox.textContent = "";
    result.hidden = false;
    result.focus({ preventScroll: true });
    result.scrollIntoView({ block: "nearest" });
  } catch (error) {
    if (active !== revision) return;
    window.trackSiteEvent?.("cep_error", {
      error_type: error.message === "CEP não encontrado" ? "not_found" : "service_unavailable"
    });
    statusBox.textContent = error.message === "CEP não encontrado"
      ? "CEP não encontrado. Confira os números e tente novamente."
      : "Não foi possível consultar agora. Você pode tentar novamente ou consultar diretamente pelo WhatsApp.";
    fallbackWhatsapp.href = `https://wa.me/${PHONE}?text=${encodeURIComponent(requestText("Olá, Tia Cris! Não consegui consultar o CEP e gostaria de verificar uma rota"))}`;
    fallbackWhatsapp.hidden = false;
  } finally {
    if (active === revision) setBusy(false);
  }
});

document.querySelector("#year").textContent = new Date().getFullYear();
