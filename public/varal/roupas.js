(function () {
  var S = 'fill="#000" opacity=".13"', L = 'fill="#fff" opacity=".55"', R = 'fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="5"';
  var P = [
    ['M38 10 L14 24 L4 52 L24 60 L29 50 L28 118 Q60 124 92 118 L91 50 L96 60 L116 52 L106 24 L82 10 Q60 26 38 10Z', '<path d="M28 74H92M28 88H92" ' + R + '/><path d="M29 50L28 118Q34 120 40 120L36 40Z" ' + S + '/>', 30, 90],
    ['M30 10 H90 L98 122 L68 123 L60 58 L52 123 L22 122Z', '<path d="M30 10H90L91 21H29Z" ' + S + '/><path d="M60 21V58M38 26Q36 36 30 37M82 26Q84 36 90 37" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="3"/>', 27, 93],
    ['M42 10 Q46 24 60 25 Q74 24 78 10 L88 13 L80 50 L104 114 Q82 126 60 119 Q38 126 16 114 L40 50 L32 13Z', '<path d="M40 50H80L82 57H38Z" ' + L + '/><g ' + L + '><circle cx="42" cy="78" r="5"/><circle cx="62" cy="72" r="5"/><circle cx="80" cy="84" r="5"/><circle cx="32" cy="102" r="5"/><circle cx="56" cy="98" r="5"/><circle cx="78" cy="108" r="5"/></g>', 34, 86],
    ['M16 10 H104 V112 H16Z', '<path d="M16 88H104M16 100H104" ' + R + '/><path d="M16 112v9M24 112v9M32 112v9M40 112v9M48 112v9M56 112v9M64 112v9M72 112v9M80 112v9M88 112v9M96 112v9M104 112v9" stroke="var(--c)" stroke-width="4"/><path d="M16 10H30V112H16Z" ' + S + '/>', 18, 102],
    ['M22 10 H52 V76 Q52 90 40 98 L26 110 Q12 118 6 106 Q2 96 14 88 Q22 82 22 72Z M70 10 H100 V76 Q100 90 88 98 L74 110 Q60 118 54 106 Q50 96 62 88 Q70 82 70 72Z', '<path d="M22 24H52M22 36H52M70 24H100M70 36H100" ' + R + '/><path d="M6 106Q2 96 14 88L26 110Q12 118 6 106ZM54 106Q50 96 62 88L74 110Q60 118 54 106Z" ' + S + '/>', 26, 96],
    ['M24 10 H96 L106 92 L68 97 L60 54 L52 97 L14 92Z', '<path d="M24 10H96L97 22H23Z" ' + S + '/><path d="M33 30l8 8-8 8-8-8zM86 30l8 8-8 8-8-8zM30 62l8 8-8 8-8-8zM90 62l8 8-8 8-8-8z" ' + L + '/>', 23, 97],
    ['M40 10 L16 22 L8 84 L24 87 L30 52 L29 118 H91 L90 52 L96 87 L112 84 L104 22 L80 10 L60 26Z', '<path d="M40 10L60 26L48 38L34 14ZM80 10L60 26L72 38L86 14Z" ' + L + '/><path d="M60 30V118" stroke="#000" stroke-opacity=".18" stroke-width="3"/><g fill="#000" opacity=".3"><circle cx="66" cy="50" r="2.6"/><circle cx="66" cy="68" r="2.6"/><circle cx="66" cy="86" r="2.6"/><circle cx="66" cy="104" r="2.6"/></g>', 30, 90],
    ['M42 10 H78 L82 46 Q100 52 104 62 L100 112 Q60 126 20 112 L16 62 Q20 52 38 46Z', '<path d="M38 72H82V94Q60 104 38 94Z" ' + S + '/><path d="M20 112Q60 126 100 112L99 103Q60 117 21 103Z" ' + L + '/>', 44, 76],
    ['M34 10 H46 V34 H74 V10 H86 V60 L94 120 L67 122 L60 78 L53 122 L26 120 L34 60Z', '<path d="M46 40H74V58H46Z" ' + S + '/><circle cx="40" cy="36" r="4" ' + L + '/><circle cx="80" cy="36" r="4" ' + L + '/><path d="M34 66H86" stroke="#000" stroke-opacity=".18" stroke-width="3"/>', 39, 81],
    ['M6 10 H114 V110 Q100 118 87 110 T60 110 T33 110 T6 110Z', '<path d="M6 10H114V24H6Z" fill="#14264a" opacity=".12"/><path d="M6 10H18V112L6 110ZM52 10H62V110L52 111Z" fill="#14264a" opacity=".07"/>', 14, 106]
  ];
  var PREG = function (x) { return '<path d="M' + (x - 4) + ' 0h8l1 20h-4l-1-8-1 8h-4z" fill="#e0a458"/><path d="M' + (x - 5) + ' 8h10v3h-10z" fill="#8a5a24"/>'; };
  window.roupa = function (r, cor, dentro, solta) {
    var p = P[r];
    return '<svg class="roupa" viewBox="0 0 120 126" style="--c:' + cor + '" aria-hidden="true"><path d="' + p[0] + '" fill="var(--c)"/>' + p[1] + (dentro || '') + (solta ? '' : PREG(p[2] + 3) + PREG(p[3] - 3)) + '</svg>';
  };
  window.pregador = '<svg class="preg" viewBox="0 0 14 24" aria-hidden="true"><path d="M2 1h10l1 22H9l-2-9-2 9H1z" fill="currentColor"/><path d="M1 9h12v3H1z" fill="#14264a" opacity=".55"/></svg>';
  window.CORES = ['#e5432d', '#f7b51e', '#2c7a4b', '#e86a9a', '#7a4fb5', '#f2792b', '#1d8a99', '#a83a5c', '#8aa31c', '#2f5fc4'];
  var W = {
    sol: '<circle cx="12" cy="12" r="5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4.2 4.2L7 7M17 17l2.800 2.800M19.800 4.200L17 7M7 17l-2.800 2.800"/>',
    neblina: '<path d="M3 7h12M8 12h13M3 17h9M16 17h5"/>',
    garoa: '<path d="M6 13a4 4 0 010-8 6 6 0 0111-1 4.500 4.500 0 011 9z"/><path d="M8 17l-1 3M13 17l-1 3M18 17l-1 3"/>',
    ventania: '<path d="M2 9h12a3 3 0 10-3-3M2 14h17a3 3 0 11-3 3M2 19h7"/>',
    temporal: '<path d="M6 13a4 4 0 010-8 6 6 0 0111-1 4.500 4.500 0 011 9z"/><path d="M13 11l-4 6h5l-3 6"/>'
  };
  window.tempoIco = function (c) { return '<svg class="tico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + W[c] + '</svg>'; };
})();
