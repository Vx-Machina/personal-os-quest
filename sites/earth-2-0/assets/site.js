/* Earth 2.0: calm day meadow; only the clouds move */
(function () {
  'use strict';
  new PX.Backdrop(document.getElementById('scene'), { scenes: [PX.dayScene(21, { peakTop: 0.2 })] });
  PX.forms();
})();
