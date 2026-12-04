// Spillets adresse ender altid på /. Coolify fjerner /spil/aos, før værten ser adressen, så værten kan ikke se, om der
// stod en skråstreg til sidst. Derfor sender siden selv /spil/aos videre til /spil/aos/ (før noget andet hentes).
(function () {
  var sti = '/spil/aos';
  if (location.pathname === sti) location.replace(sti + '/' + location.search + location.hash);
})();
