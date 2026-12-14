fetch("/api/meg").then(function (svar) {
  if (!svar.ok) location.href = "index.html";
});
