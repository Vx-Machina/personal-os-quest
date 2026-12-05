/* Palladium Nexus: twilight neon city backdrop */
(function () {
  'use strict';
  new PX.Backdrop(document.getElementById('scene'), { scenes: [PX.twilightScene(5, { neon: true })] });
  PX.forms();
})();
