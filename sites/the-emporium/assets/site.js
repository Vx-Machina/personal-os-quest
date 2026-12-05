/* The Emporium: autumn forest backdrop and pixel-art item placeholders */
(function () {
  'use strict';
  new PX.Backdrop(document.getElementById('scene'), { scenes: [PX.forestScene(3)] });
  PX.forms();

  var C = {
    k: '#140c0c', d: '#3a3a46', m: '#5c5e6e', l: '#8e92a6', w: '#d2d6e2',
    y: '#f0c040', o: '#e0602a', O: '#f6a04a', g: '#1f6a3c', G: '#3aa05a', t: '#8a5a2e', T: '#b8803e', c: '#7fe9ff', r: '#c83a2a'
  };
  var S = {
    servo: [
      '................',
      '................',
      '....kkkkkkkkk...',
      '...kwllllllmk...',
      '...kmmmmmmmmdk..',
      '.kkkmdyyyyydmk..',
      'kllkmdyoooydmkkk',
      'kmmkmdyyyyydmkck',
      '.kkkmddddddddkkk',
      '...kmmmmmmmmdk..',
      '...kdddddddddk..',
      '....kkkkkkkkk...',
      '....kmk...kmk...',
      '....kkk...kkk...',
      '................',
      '................'
    ],
    arm: [
      '..........kkk...',
      '.........kOOOk..',
      '........kOoOk.k.',
      '.......kOok..kwk',
      '......kOok..kwk.',
      '.....kOok..kwk..',
      '....kOOkkkkwk...',
      '...kOOOOOOOk....',
      '...kOoOkkkk.....',
      '...kOOOk........',
      '....kkk.........',
      '....kmk.........',
      '...kmlmk........',
      '..kmmlmmk.......',
      '.kddddddk.......',
      '.kkkkkkkk.......'
    ],
    board: [
      '................',
      '.kkkkkkkkkkkkkk.',
      '.kggggggggggggk.',
      '.kgwgggggggwggk.',
      '.kggkkkkkkkggGk.',
      '.kggkddddddkgGk.',
      '.kGgkdlllldkggk.',
      '.kggkddddddkggk.',
      '.kggkkkkkkkkggk.',
      '.kgggGgggGgggGk.',
      '.kgyyggrrggcgg k',
      '.kggggggggggggk.',
      '.kkkkkkkkkkkkkk.',
      '..y.y.y.y.y.y...',
      '..y.y.y.y.y.y...',
      '................'
    ],
    rail: [
      '................',
      '................',
      '................',
      '.....kkkkkk.....',
      '....kwllllwk....',
      '....kmmmmmmk....',
      '....kmyyyymk....',
      'kkkkkkkkkkkkkkkk',
      'klllllllllllllkk',
      'kmmmmmmmmmmmmmmk',
      'kdmdddmdddmdddmk',
      'kkkkkkkkkkkkkkkk',
      '................',
      '................',
      '................',
      '................'
    ],
    crate: [
      '................',
      '.kkkkkkkkkkkkkk.',
      '.kTTTTTTTTTTTTk.',
      '.kTttttttttttTk.',
      '.kTtttttyttttTk.',
      '.kTttttyyytttTk.',
      '.kTtyyyyyyyyyTk.',
      '.kTtttyyyyyttTk.',
      '.kTttyyttyytTTk.',
      '.kTtyyttttyytTk.',
      '.kTttttttttttTk.',
      '.kTTTTTTTTTTTTk.',
      '.kkkkkkkkkkkkkk.',
      '..kk........kk..',
      '................',
      '................'
    ]
  };
  /* the gear is drawn procedurally */
  function gear() {
    var rows = [];
    for (var y = 0; y < 16; y++) {
      var row = '';
      for (var x = 0; x < 16; x++) {
        var dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
        var tooth = Math.cos(a * 8) > 0.2;
        var ch = '.';
        if (d < 2) ch = '.';
        else if (d < 2.9) ch = 'k';
        else if (d < 5.6) ch = (dx + dy < -2) ? 'w' : (dx + dy > 3 ? 'm' : 'l');
        else if (d < 7.3 && tooth) ch = (dx + dy < 0) ? 'l' : 'd';
        else if (d < 6.4) ch = 'k';
        if (ch !== '.' && ch !== 'k' && (d > 6.9 || (d > 5.3 && d < 5.7 && !tooth))) ch = 'k';
        row += ch;
      }
      rows.push(row);
    }
    return rows;
  }
  S.gear = gear();
  document.querySelectorAll('canvas[data-sprite]').forEach(function (cv) {
    var rows = S[cv.getAttribute('data-sprite')];
    if (!rows) return;
    /* draw a 16x16 sprite centred on a 24x18 stall with a floor shadow */
    var big = document.createElement('canvas');
    PX.sprite(big, rows, C);
    cv.width = 24; cv.height = 18;
    var g = cv.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(5, 16, 14, 1);
    g.drawImage(big, 4, 1);
  });
})();
