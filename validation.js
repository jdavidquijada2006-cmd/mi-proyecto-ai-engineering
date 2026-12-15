"use strict";

const form = document.getElementById("application-form");
const country = document.getElementById("country");
const city = document.getElementById("city");
const otherCity = document.getElementById("otherCity");
const otherCityField = document.getElementById("other-city-field");
const phone = document.getElementById("phone");
const prefix = document.getElementById("phone-prefix");
const phoneHelp = document.getElementById("phone-help");
const storageNotice = document.getElementById("storage-notice");
const confirmation = document.getElementById("confirmation");
const storageKey = "trackflow-commercial-application";
const fields = [...form.querySelectorAll("input, select, textarea")];
const touched = new Set();
const countries = {
  US: { prefix: "+1", digits: 10, cities: ["Los Ángeles", "Nueva York", "Miami", "Chicago", "Houston", "San Francisco"] },
  ES: { prefix: "+34", digits: 9, cities: ["Zaragoza", "Madrid", "Barcelona", "Valencia", "Sevilla", "Bilbao"] }
};

function storageError() {
  storageNotice.textContent = "No se pudo acceder al almacenamiento local. El borrador puede no conservarse o eliminarse; revisa la configuración de tu navegador.";
  storageNotice.hidden = false;
}

function updateLocation(selectedCity = "") {
  const config = countries[country.value];
  prefix.textContent = config ? config.prefix : "—";
  phoneHelp.textContent = config
    ? `Introduce ${config.digits} dígitos sin el indicativo ${config.prefix}.`
    : "Selecciona un país e introduce el número sin indicativo.";
  city.replaceChildren(new Option(config ? "Selecciona una ciudad" : "Selecciona primero un país", ""));
  city.disabled = !config;
  if (config) {
    config.cities.forEach((name) => city.add(new Option(name, name)));
    city.add(new Option("Otra ciudad", "otra"));
    city.value = selectedCity;
  }
  updateOtherCity();
}

function updateOtherCity() {
  const active = city.value === "otra";
  otherCityField.hidden = !active;
  otherCity.disabled = !active;
  otherCity.required = active;
  if (!active) {
    otherCity.value = "";
    clearError(otherCity);
  }
}

function clearError(field) {
  field.removeAttribute("aria-invalid");
  const error = document.getElementById(`${field.id}-error`);
  if (error) error.textContent = "";
}

function validate(field) {
  if (field.disabled) {
    clearError(field);
    return true;
  }
  let message = "";
  const value = field.value.trim();
  if (field.required && (field.type === "checkbox" ? !field.checked : !value)) {
    message = field.type === "checkbox" ? "Debes aceptar las condiciones para continuar." : "Completa este campo.";
  } else if (field.type === "email" && value && field.validity.typeMismatch) {
    message = "Introduce un correo electrónico válido.";
  } else if (field === phone && value && countries[country.value]) {
    const digits = value.replace(/[\s().-]/g, "");
    if (!/^\d+$/.test(digits) || digits.length !== countries[country.value].digits) {
      message = `Introduce ${countries[country.value].digits} dígitos sin indicativo.`;
    }
  }
  const error = document.getElementById(`${field.id}-error`);
  if (error) error.textContent = message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
  return !message;
}

function saveDraft() {
  const draft = {};
  fields.forEach((field) => {
    draft[field.name] = field.type === "checkbox" ? field.checked : field.value;
  });
  try {
    localStorage.setItem(storageKey, JSON.stringify(draft));
  } catch {
    storageError();
  }
}

function restoreDraft() {
  let draft;
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return;
    draft = JSON.parse(saved);
  } catch {
    storageError();
    return;
  }
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
    storageError();
    return;
  }
  country.value = typeof draft.country === "string" ? draft.country : "";
  updateLocation(typeof draft.city === "string" ? draft.city : "");
  fields.forEach((field) => {
    if (field === country || field === city || field.disabled) return;
    if (field.type === "checkbox") field.checked = draft[field.name] === true;
    else if (typeof draft[field.name] === "string") field.value = draft[field.name];
  });
}

function removeDraft() {
  try {
    localStorage.removeItem(storageKey);
    return true;
  } catch {
    storageError();
    return false;
  }
}

function resetForm() {
  form.reset();
  updateLocation();
  fields.forEach(clearError);
  touched.clear();
}

form.addEventListener("input", (event) => {
  const field = event.target;
  if (!fields.includes(field)) return;
  confirmation.hidden = true;
  if (field === country) {
    updateLocation();
    if (touched.has(city)) validate(city);
    if (touched.has(phone)) validate(phone);
  } else if (field === city) {
    updateOtherCity();
  }
  touched.add(field);
  validate(field);
  saveDraft();
});

form.addEventListener("focusout", (event) => {
  if (fields.includes(event.target)) {
    touched.add(event.target);
    validate(event.target);
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  let firstInvalid = null;
  fields.forEach((field) => {
    touched.add(field);
    if (!validate(field) && !firstInvalid) firstInvalid = field;
  });
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }
  if (!removeDraft()) return;
  resetForm();
  confirmation.hidden = false;
  confirmation.focus();
});

document.getElementById("clear-button").addEventListener("click", () => {
  removeDraft();
  resetForm();
  confirmation.hidden = true;
  document.getElementById("name").focus();
});

updateLocation();
restoreDraft();
document.getElementById("submit-button").disabled = false;
