/* Sol e declinação magnética. Tempos em ms (Date.now), ângulos em graus, azimute a partir do norte verdadeiro. */
(function () {
  var RAD = Math.PI / 180, DIA = 864e5, HORA = 36e5;

  function sol(t, lat, lng) {
    var d = t / DIA - 10957.5, T = d / 36525;
    var M = RAD * (357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    var C = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    var no = RAD * (125.04 - 1934.136 * T), nut = -0.00478 * Math.sin(no);
    var L = RAD * (280.46646 + 36000.76983 * T + 0.0003032 * T * T + C - 0.00569 + nut);
    var e = RAD * (23.439291 - 0.0130042 * T + 0.00256 * Math.cos(no));
    var dec = Math.asin(Math.sin(L) * Math.sin(e));
    var ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
    var H = RAD * (280.46061837 + 360.98564736629 * d + nut * Math.cos(e) + lng) - ra;
    var f = lat * RAD;
    var alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
    var az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(dec) * Math.cos(f)) / RAD + 180;
    return { az: (az % 360 + 360) % 360, alt: alt / RAD };
  }

  function cruza(lat, lng, h0, de, ate) {
    var passo = (ate - de) / 180, a = de, fa = sol(a, lat, lng).alt - h0, b, fb, i, m, fm;
    for (i = 1; i <= 180; i++) {
      b = de + passo * i; fb = sol(b, lat, lng).alt - h0;
      if (fa >= 0 !== fb >= 0) break;
      a = b; fa = fb;
    }
    if (i > 180) return null;
    for (i = 0; i < 24; i++) {
      m = (a + b) / 2; fm = sol(m, lat, lng).alt - h0;
      if (fm >= 0 === fa >= 0) { a = m; fa = fm; } else b = m;
    }
    return (a + b) / 2;
  }

  // Eventos do dia civil (ano, mês 0-11, dia) no ponto dado.
  function dia(ano, mes, d, lat, lng) {
    var meio = Date.UTC(ano, mes, d, 12) - lng / 15 * HORA;
    var a = meio - HORA, b = meio + HORA, i, m1, m2;
    for (i = 0; i < 40; i++) {
      m1 = a + (b - a) / 3; m2 = b - (b - a) / 3;
      if (sol(m1, lat, lng).alt < sol(m2, lat, lng).alt) a = m1; else b = m2;
    }
    var pino = (a + b) / 2, topo = sol(pino, lat, lng);
    function par(h0) {
      if (topo.alt < h0) return { ini: null, fim: null };
      return { ini: cruza(lat, lng, h0, pino, pino - 12 * HORA), fim: cruza(lat, lng, h0, pino, pino + 12 * HORA) };
    }
    function com(t) { return t == null ? null : { t: t, az: sol(t, lat, lng).az }; }
    var s = par(-0.833);
    return {
      pino: { t: pino, alt: topo.alt, az: topo.az },
      nascer: com(s.ini), por: com(s.fim),
      civil: par(-6), nautico: par(-12),
      semNoite: topo.alt >= -0.833 && s.ini == null,
      semDia: topo.alt < -0.833
    };
  }

  // WMM2025 (NOAA/NCEI), grau 12. Índice n(n+1)/2 + m - 1.
  var G = [-29351.8, -1410.8, -2556.6, 2951.1, 1649.3, 1361, -2404.1, 1243.8, 453.6, 895, 799.5, 55.7, -281.1, 12.1, -233.2, 368.9, 187.2, -138.7, -142, 20.9, 64.4, 63.8, 76.9, -115.7, -40.9, 14.9, -60.7, 79.5, -77, -8.8, 59.3, 15.8, 2.5, -11.1, 14.2, 23.2, 10.8, -17.5, 2, -21.7, 16.9, 15, -16.8, 0.9, 4.6, 7.8, 3, -0.2, -2.5, -13.1, 2.4, 8.6, -8.7, -12.9, -1.3, -6.4, 0.2, 2, -1, -0.6, -0.9, 1.5, 0.9, -2.7, -3.9, 2.9, -1.5, -2.5, 2.4, -0.6, -0.1, -0.6, -0.1, 1.1, -1, -0.2, 2.6, -2, -0.2, 0.3, 1.2, -1.3, 0.6, 0.6, 0.5, -0.1, -0.4, -0.2, -1.3, -0.7];
  var H = [0, 4545.4, 0, -3133.6, -815.1, 0, -56.6, 237.5, -549.5, 0, 278.6, -133.9, 212, -375.6, 0, 45.4, 220.2, -122.9, 43, 106.1, 0, -18.4, 16.8, 48.8, -59.8, 10.9, 72.7, 0, -48.9, -14.4, -1, 23.4, -7.4, -25.1, -2.3, 0, 7.1, -12.6, 11.4, -9.7, 12.7, 0.7, -5.2, 3.9, 0, -24.8, 12.2, 8.3, -3.3, -5.2, 7.2, -0.6, 0.8, 10, 0, 3.3, 0, 2.4, 5.3, -9.1, 0.4, -4.2, -3.8, 0.9, -9.1, 0, 0, 2.9, -0.6, 0.2, 0.5, -0.3, -1.2, -1.7, -2.9, -1.8, -2.3, 0, -1.3, 0.7, 1, -1.4, 0, 0.6, -0.1, 0.8, 0.1, -1, 0.1, 0.2];
  var DG = [12, 9.7, -11.6, -5.2, -8, -1.3, -4.2, 0.4, -15.6, -1.6, -2.4, -6, 5.6, -7, 0.6, 1.4, 0, 0.6, 2.2, 0.9, -0.2, -0.4, 0.9, 1.2, -0.9, 0.3, 0.9, 0, -0.1, -0.1, 0.5, -0.1, -0.8, -0.8, 0.8, -0.1, 0.2, 0, 0.5, -0.1, 0.3, 0.2, 0, 0.2, 0, -0.1, 0.1, 0.3, -0.3, 0, 0.3, -0.1, 0.1, -0.1, 0.1, 0, 0.1, 0.1, 0, -0.3, 0, -0.1, -0.1, 0, 0, 0, 0, 0, 0, 0, -0.1, 0, 0, -0.1, -0.1, -0.1, -0.1, 0, 0, 0, 0, 0, 0, 0.1, 0, 0, 0, -0.1, 0, -0.1];
  var DH = [0, -21.5, 0, -27.7, -12.1, 0, 4, -0.3, -4.1, 0, -1.1, 4.1, 1.6, -4.4, 0, -0.5, 2.2, 0.4, 1.7, 1.9, 0, 0.3, -1.6, -0.4, 0.9, 0.7, 0.9, 0, 0.6, 0.5, -0.8, 0, -1, 0.6, -0.2, 0, -0.2, 0.5, -0.4, 0.4, -0.5, -0.6, 0.3, 0.2, 0, -0.3, 0.3, -0.3, 0.3, 0.2, -0.1, -0.2, 0.4, 0.1, 0, 0, 0, -0.2, 0.1, -0.1, 0.1, 0, -0.1, 0.2, 0, 0, 0, 0.1, 0, 0.1, 0, 0, 0.1, 0, 0, 0, 0, 0, 0, 0, -0.1, 0.1, 0, 0, 0, 0, 0, 0, 0, -0.1];

  // Declinação magnética em graus (leste positivo), ao nível do mar.
  function declinacao(lat, lng, t) {
    var dt = new Date(t == null ? Date.now() : t), ano = dt.getUTCFullYear();
    var anos = ano + (dt - Date.UTC(ano, 0, 1)) / (365.25 * DIA) - 2025;
    var f = lat * RAD, l = lng * RAD, A = 6378.137, E2 = 0.00669437999014;
    var rc = A / Math.sqrt(1 - E2 * Math.sin(f) * Math.sin(f));
    var p = rc * Math.cos(f), z = rc * (1 - E2) * Math.sin(f), r = Math.sqrt(p * p + z * z);
    var fc = Math.asin(z / r), s = Math.sin(fc), c = Math.cos(fc);
    var P = [[1]], dP = [[0]], n, m, k, q, i, X = 0, Y = 0, Z = 0, rr, g, h, cs, sn;
    for (n = 1; n <= 12; n++) {
      P[n] = []; dP[n] = [];
      for (m = 0; m <= n; m++) {
        if (m === n) {
          k = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n));
          P[n][n] = k * c * P[n - 1][n - 1];
          dP[n][n] = k * (c * dP[n - 1][n - 1] - s * P[n - 1][n - 1]);
        } else {
          q = Math.sqrt(n * n - m * m);
          k = n - 2 >= m ? Math.sqrt((n - 1) * (n - 1) - m * m) : 0;
          P[n][m] = ((2 * n - 1) * s * P[n - 1][m] - (k ? k * P[n - 2][m] : 0)) / q;
          dP[n][m] = ((2 * n - 1) * (s * dP[n - 1][m] + c * P[n - 1][m]) - (k ? k * dP[n - 2][m] : 0)) / q;
        }
      }
    }
    for (n = 1; n <= 12; n++) {
      rr = Math.pow(6371.2 / r, n + 2);
      for (m = 0; m <= n; m++) {
        i = n * (n + 1) / 2 + m - 1;
        g = G[i] + anos * DG[i]; h = H[i] + anos * DH[i];
        cs = Math.cos(m * l); sn = Math.sin(m * l);
        X -= rr * (g * cs + h * sn) * dP[n][m];
        Y += rr * m * (g * sn - h * cs) * P[n][m];
        Z -= rr * (n + 1) * (g * cs + h * sn) * P[n][m];
      }
    }
    Y /= c;
    var psi = fc - f;
    return Math.atan2(Y, X * Math.cos(psi) - Z * Math.sin(psi)) / RAD;
  }

  window.Astro = { sol: sol, dia: dia, declinacao: declinacao };
})();
