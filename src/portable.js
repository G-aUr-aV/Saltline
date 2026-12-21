// Generated from render.c by tools/compile.sh
export function portable(){

  var bufferView;
  var base64ReverseLookup = new Uint8Array(123/*'z'+1*/);
  for (var i = 25; i >= 0; --i) {
    base64ReverseLookup[48+i] = 52+i; // '0-9'
    base64ReverseLookup[65+i] = i; // 'A-Z'
    base64ReverseLookup[97+i] = 26+i; // 'a-z'
  }
  base64ReverseLookup[43] = 62; // '+'
  base64ReverseLookup[47] = 63; // '/'
  /** @noinline Inlining this function would mean expanding the base64 string 4x times in the source code, which Closure seems to be happy to do. */
  function base64DecodeToExistingUint8Array(uint8Array, offset, b64) {
    var b1, b2, i = 0, j = offset, bLength = b64.length, end = offset + (bLength*3>>2) - (b64[bLength-2] == '=') - (b64[bLength-1] == '=');
    for (; i < bLength; i += 4) {
      b1 = base64ReverseLookup[b64.charCodeAt(i+1)];
      b2 = base64ReverseLookup[b64.charCodeAt(i+2)];
      uint8Array[j++] = base64ReverseLookup[b64.charCodeAt(i)] << 2 | b1 >> 4;
      if (j < end) uint8Array[j++] = b1 << 4 | b2 >> 2;
      if (j < end) uint8Array[j++] = b2 << 6 | base64ReverseLookup[b64.charCodeAt(i+3)];
    }
    return uint8Array;
  }
function initActiveSegments(imports) {
  base64DecodeToExistingUint8Array(bufferView, 1048576, "IAAQACCgnAAg9AsBIPRrASD0ewEglAgC");
}

  function wasm2js_memory_fill(dest, value, size) {
    dest = dest >>> 0;
    size = size >>> 0;
    if (dest + size > bufferView.length) throw "trap: invalid memory.fill";
    bufferView.fill(value, dest, dest + size);
  }
      
function asmFunc(imports) {
 var buffer = new ArrayBuffer(70516736);
 var HEAP8 = new Int8Array(buffer);
 var HEAP16 = new Int16Array(buffer);
 var HEAP32 = new Int32Array(buffer);
 var HEAPU8 = new Uint8Array(buffer);
 var HEAPU16 = new Uint16Array(buffer);
 var HEAPU32 = new Uint32Array(buffer);
 var HEAPF32 = new Float32Array(buffer);
 var HEAPF64 = new Float64Array(buffer);
 var Math_imul = Math.imul;
 var Math_fround = Math.fround;
 var Math_abs = Math.abs;
 var Math_clz32 = Math.clz32;
 var Math_min = Math.min;
 var Math_max = Math.max;
 var Math_floor = Math.floor;
 var Math_ceil = Math.ceil;
 var Math_trunc = Math.trunc;
 var Math_sqrt = Math.sqrt;
 var global$0 = 1048576;
 function $0($0_1) {
  $0_1 = $0_1 | 0;
  if ($0_1 >>> 0 >= 6) {
   return Math_imul($0_1, 1398100) + 25736232 | 0
  }
  return HEAP32[($0_1 << 2) - -1048576 >> 2];
 }
 
 function $1($0_1) {
  $0_1 = $0_1 | 0;
  var $1_1 = 0, $2_1 = 0, $3_1 = 0, $4_1 = 0, $5_1 = 0, $6_1 = 0, $7 = 0, $8 = 0, $9 = 0, $10 = 0, $11 = 0, $12 = 0;
  $2_1 = Math_imul($0_1, 1398100) + 34124832 | 0;
  $1_1 = 512;
  while (1) {
   $11 = $1_1 << 2;
   $12 = $1_1 << 3;
   $4_1 = 0;
   $7 = (Math_imul($1_1, $1_1) << 2) + $2_1 | 0;
   $5_1 = $7;
   while (1) {
    $0_1 = $2_1;
    $6_1 = 0;
    while (1) {
     $3_1 = $0_1 + $11 | 0;
     $8 = HEAP32[$3_1 + 4 >> 2] << 7;
     $3_1 = HEAP32[$3_1 >> 2] << 7;
     $9 = HEAP32[$0_1 + 4 >> 2] << 7;
     $10 = HEAP32[$0_1 >> 2] << 7;
     HEAP32[$5_1 >> 2] = (($8 & 2139127680) + ($3_1 & 2139127680) >>> 1 & 2139127680) + (($9 & 2139127680) + ($10 & 2139127680) >>> 1 & 2139127680) >>> 8 & 16711935 | (($8 & 8355840) + ($3_1 & 8355840) >>> 1 & 8355840) + (($9 & 8355840) + ($10 & 8355840) >>> 1 & 8355840) >>> 8 & 65280 | -16777216;
     $0_1 = $0_1 + 8 | 0;
     $5_1 = $5_1 + 4 | 0;
     $6_1 = $6_1 + 2 | 0;
     if ($6_1 >>> 0 < $1_1 >>> 0) {
      continue
     }
     break;
    };
    $2_1 = $2_1 + $12 | 0;
    $4_1 = $4_1 + 2 | 0;
    if ($4_1 >>> 0 < $1_1 >>> 0) {
     continue
    }
    break;
   };
   $0_1 = $1_1 >>> 0 > 3;
   $2_1 = $7;
   $1_1 = $1_1 >>> 1 | 0;
   if ($0_1) {
    continue
   }
   break;
  };
 }
 
 function $2($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7, $8, $9, $10, $11) {
  $0_1 = $0_1 | 0;
  $1_1 = $1_1 | 0;
  $2_1 = Math_fround($2_1);
  $3_1 = Math_fround($3_1);
  $4_1 = Math_fround($4_1);
  $5_1 = Math_fround($5_1);
  $6_1 = Math_fround($6_1);
  $7 = Math_fround($7);
  $8 = Math_fround($8);
  $9 = Math_fround($9);
  $10 = Math_fround($10);
  $11 = $11 | 0;
  var $12 = 0, $13 = 0, $14 = 0, $15 = 0, $16 = 0, $17 = 0, $18 = 0;
  HEAP32[17618859] = $1_1;
  HEAP32[17618858] = $0_1;
  HEAPF32[17618862] = $9;
  HEAPF32[17618863] = $2_1;
  HEAPF32[17618864] = $3_1;
  HEAPF32[17618865] = $4_1;
  HEAPF32[17618866] = $5_1;
  HEAPF32[17618867] = $6_1;
  HEAPF32[17618868] = $7;
  HEAPF32[17618869] = $8;
  HEAP32[17618871] = $11;
  $2_1 = Math_fround(Math_fround($0_1 | 0) * Math_fround(.5));
  HEAPF32[17618860] = $2_1;
  $3_1 = Math_fround(Math_fround($1_1 | 0) * Math_fround(.5));
  HEAPF32[17618861] = $3_1;
  HEAPF32[17618875] = ($11 | 0) == 2 ? Math_fround(1.5999999595806003e-03) : $11 ? Math_fround(.013000000268220901) : Math_fround(.008999999612569809);
  $11 = ($11 | 0) == 1;
  HEAPF32[17618872] = $11 ? Math_fround(40.0) : Math_fround(159.0);
  HEAPF32[17618873] = $11 ? Math_fround(64.0) : Math_fround(175.0);
  HEAPF32[17618874] = $11 ? Math_fround(77.0) : Math_fround(180.0);
  HEAP8[70475480] = 0;
  wasm2js_memory_fill(24900640, 0, Math_imul($0_1, $1_1) << 2);
  if (($0_1 | 0) > 0) {
   $4_1 = Math_fround(Math_fround(1.0) / $9);
   $11 = 70475504;
   while (1) {
    $5_1 = Math_fround(Math_fround(Math_fround($12 >>> 0) - $2_1) * $4_1);
    HEAPF32[$11 >> 2] = Math_fround(1.0) / Math_fround(Math_sqrt(Math_fround(Math_fround($5_1 * $5_1) + Math_fround(1.0))));
    $11 = $11 + 4 | 0;
    $12 = $12 + 1 | 0;
    if (($12 | 0) != ($0_1 | 0)) {
     continue
    }
    break;
   };
  }
  if (($1_1 | 0) > 0) {
   $16 = $0_1 << 2;
   $4_1 = Math_fround(Math_fround(1.0) / $9);
   $5_1 = Math_fround(Math_fround($10 * Math_fround(977.8480224609375)) + Math_fround(1024.0));
   $14 = 1048608;
   $17 = ($0_1 | 0) <= 0;
   while (1) {
    if (!$17) {
     $6_1 = Math_fround(Math_fround(Math_fround(Math_fround($3_1 - Math_fround($15 >>> 0)) * $8) * $4_1) + $7);
     $12 = 0;
     $11 = $0_1;
     while (1) {
      $18 = $12 + $14 | 0;
      $2_1 = Math_fround(HEAPF32[$12 + 70475504 >> 2] * $6_1);
      if (!($2_1 <= Math_fround(.5199999809265137))) {
       $2_1 = Math_fround($2_1 + Math_fround(-.5199999809265137));
       $2_1 = Math_fround(Math_fround($2_1 / Math_fround(Math_fround($2_1 * Math_fround(7.400000095367432)) + Math_fround(1.0))) + Math_fround(.5199999809265137));
      }
      $13 = ~~Math_fround(Math_fround($2_1 * Math_fround(-875.0)) + Math_fround(575.0));
      $13 = ($13 | 0) >= 767 ? 767 : $13;
      HEAP32[$18 >> 2] = HEAP32[((($13 | 0) > 0 ? $13 : 0) << 13 | (~~Math_fround($5_1 + HEAPF32[$12 + 34116640 >> 2]) & 2047) << 2) + 17560608 >> 2];
      $12 = $12 + 4 | 0;
      $11 = $11 - 1 | 0;
      if ($11) {
       continue
      }
      break;
     };
    }
    $14 = $14 + $16 | 0;
    $15 = $15 + 1 | 0;
    if (($15 | 0) != ($1_1 | 0)) {
     continue
    }
    break;
   };
  }
 }
 
 function $3($0_1) {
  $0_1 = Math_fround($0_1);
  HEAP8[70475480] = 1;
  HEAP32[17618869] = 1065353216;
  HEAP32[17618867] = 1065353216;
  HEAPF32[17618862] = $0_1;
  HEAP32[17618868] = 0;
  HEAP32[17618866] = 0;
  HEAP32[17618865] = 0;
  HEAP32[17618864] = 0;
  HEAP32[17618863] = 0;
  HEAP32[17618875] = 0;
 }
 
 function $4($0_1, $1_1, $2_1) {
  $0_1 = $0_1 | 0;
  $1_1 = $1_1 | 0;
  $2_1 = Math_fround($2_1);
  HEAP32[17618859] = $1_1;
  HEAP32[17618858] = $0_1;
  HEAPF32[17618860] = Math_fround($0_1 | 0) * Math_fround(.5);
  HEAPF32[17618861] = Math_fround($1_1 | 0) * Math_fround(.5);
  HEAP32[17618871] = 0;
  $0_1 = Math_imul($0_1, $1_1) << 2;
  wasm2js_memory_fill(24900640, 0, $0_1);
  wasm2js_memory_fill(1048608, 0, $0_1);
  HEAP8[70475480] = 1;
  HEAP32[17618869] = 1065353216;
  HEAP32[17618867] = 1065353216;
  HEAPF32[17618862] = $2_1;
  HEAP32[17618868] = 0;
  HEAP32[17618866] = 0;
  HEAP32[17618865] = 0;
  HEAP32[17618864] = 0;
  HEAP32[17618863] = 0;
  HEAP32[17618875] = 0;
 }
 
 function $5($0_1, $1_1) {
  $0_1 = $0_1 | 0;
  $1_1 = $1_1 | 0;
  var $2_1 = 0, $3_1 = 0, $4_1 = 0, $5_1 = 0, $6_1 = Math_fround(0), $7 = Math_fround(0), $8 = Math_fround(0), $9 = 0, $10 = Math_fround(0), $11 = 0, $12 = Math_fround(0), $13 = Math_fround(0), $14 = Math_fround(0), $15 = Math_fround(0), $16 = Math_fround(0), $17 = 0, $18 = Math_fround(0), $19 = Math_fround(0), $20 = 0, $21 = Math_fround(0), $22 = 0, $23 = Math_fround(0), $24 = Math_fround(0), $25 = Math_fround(0), $26 = Math_fround(0), $27 = Math_fround(0), $28 = Math_fround(0), $29 = Math_fround(0), $30 = Math_fround(0), $31 = 0, $32 = 0, $33 = 0, $34 = Math_fround(0), $35 = 0, $36 = Math_fround(0), $37 = Math_fround(0), $38 = 0, $39 = 0;
  $3_1 = global$0 - 336 | 0;
  global$0 = $3_1;
  if (($0_1 | 0) < ($1_1 | 0)) {
   $21 = HEAPU8[70475480] ? Math_fround(.017999999225139618) : Math_fround(.054999999701976776);
   $22 = $3_1 + 244 | 0;
   $38 = $3_1 + 280 | 0;
   $32 = $3_1 + 284 | 0;
   $20 = $3_1 + 264 | 0;
   while (1) {
    $12 = HEAPF32[17618862];
    $6_1 = HEAPF32[17618867];
    $2_1 = Math_imul($0_1, 76);
    $8 = HEAPF32[17618863];
    $13 = Math_fround(HEAPF32[$2_1 + 10264648 >> 2] - $8);
    $10 = HEAPF32[17618866];
    $7 = HEAPF32[17618865];
    $14 = Math_fround(HEAPF32[$2_1 + 10264656 >> 2] - $7);
    $28 = Math_fround(Math_fround($6_1 * $13) - Math_fround($10 * $14));
    $23 = Math_fround($12 * $28);
    $16 = HEAPF32[17618860];
    $24 = Math_fround(-$16);
    $26 = Math_fround(HEAPF32[$2_1 + 10264628 >> 2] - $8);
    $27 = Math_fround(HEAPF32[$2_1 + 10264636 >> 2] - $7);
    $29 = Math_fround(Math_fround($6_1 * $26) - Math_fround($10 * $27));
    $25 = Math_fround($12 * $29);
    $33 = $2_1 + 10264608 | 0;
    $36 = Math_fround(HEAPF32[$33 >> 2] - $8);
    $37 = Math_fround(HEAPF32[$2_1 + 10264616 >> 2] - $7);
    $30 = Math_fround(Math_fround($6_1 * $36) - Math_fround($10 * $37));
    $15 = Math_fround($12 * $30);
    $7 = Math_fround(Math_fround($6_1 * $14) + Math_fround($10 * $13));
    $13 = HEAPF32[17618869];
    $14 = HEAPF32[17618868];
    $19 = HEAPF32[17618864];
    $18 = Math_fround(HEAPF32[$2_1 + 10264652 >> 2] - $19);
    $8 = Math_fround(Math_fround($7 * $13) + Math_fround($14 * $18));
    $4_1 = ($23 > Math_fround($16 * $8)) << 2 | ($23 < Math_fround($8 * $24)) << 1;
    $23 = Math_fround(Math_fround($13 * $18) - Math_fround($7 * $14));
    $7 = Math_fround($12 * $23);
    $18 = HEAPF32[17618861];
    $34 = Math_fround(-$18);
    $9 = $8 < $21;
    $4_1 = $4_1 | ($7 < Math_fround($8 * $34)) << 3 | ($7 > Math_fround($18 * $8)) << 4 | $9;
    $26 = Math_fround(Math_fround($6_1 * $27) + Math_fround($10 * $26));
    $27 = Math_fround(HEAPF32[$2_1 + 10264632 >> 2] - $19);
    $7 = Math_fround(Math_fround($26 * $13) + Math_fround($14 * $27));
    $17 = ($25 > Math_fround($16 * $7)) << 2 | ($25 < Math_fround($7 * $24)) << 1;
    $25 = Math_fround(Math_fround($13 * $27) - Math_fround($26 * $14));
    $26 = Math_fround($12 * $25);
    $11 = $7 < $21;
    $27 = $16;
    $10 = Math_fround(Math_fround($6_1 * $37) + Math_fround($10 * $36));
    $16 = Math_fround(HEAPF32[$2_1 + 10264612 >> 2] - $19);
    $6_1 = Math_fround(Math_fround($10 * $13) + Math_fround($14 * $16));
    $19 = $12;
    $12 = Math_fround(Math_fround($13 * $16) - Math_fround($10 * $14));
    $10 = Math_fround($19 * $12);
    $5_1 = $6_1 < $21;
    block1 : {
     if ($4_1 & (($17 | ($26 < Math_fround($7 * $34)) << 3 | ($26 > Math_fround($18 * $7)) << 4 | $11) & (($15 > Math_fround($27 * $6_1)) << 2 | ($15 < Math_fround($6_1 * $24)) << 1 | ($10 < Math_fround($6_1 * $34)) << 3 | ($10 > Math_fround($18 * $6_1)) << 4 | $5_1))) {
      break block1
     }
     $18 = HEAPF32[$2_1 + 10264664 >> 2];
     $10 = HEAPF32[$2_1 + 10264660 >> 2];
     $13 = HEAPF32[$2_1 + 10264644 >> 2];
     $14 = HEAPF32[$2_1 + 10264640 >> 2];
     $16 = HEAPF32[$2_1 + 10264624 >> 2];
     $24 = HEAPF32[$2_1 + 10264620 >> 2];
     block11 : {
      block10 : {
       block3 : {
        if (!($9 | ($5_1 | $11))) {
         HEAPF32[$3_1 + 276 >> 2] = $10;
         HEAPF32[$3_1 + 272 >> 2] = $8;
         HEAPF32[$3_1 + 268 >> 2] = $23;
         HEAPF32[$3_1 + 264 >> 2] = $28;
         HEAPF32[$3_1 + 260 >> 2] = $13;
         HEAPF32[$3_1 + 256 >> 2] = $14;
         HEAPF32[$3_1 + 252 >> 2] = $7;
         HEAPF32[$3_1 + 248 >> 2] = $25;
         HEAPF32[$3_1 + 244 >> 2] = $29;
         HEAPF32[$3_1 + 240 >> 2] = $16;
         HEAPF32[$3_1 + 236 >> 2] = $24;
         HEAPF32[$3_1 + 232 >> 2] = $6_1;
         HEAPF32[$3_1 + 228 >> 2] = $12;
         HEAPF32[$3_1 + 224 >> 2] = $30;
         $4_1 = 3;
         $2_1 = $38;
         break block3;
        }
        block5 : {
         if ($9 ^ $6_1 >= $21) {
          $4_1 = 0;
          $2_1 = $3_1 + 224 | 0;
          break block5;
         }
         $19 = Math_fround($6_1 - $8);
         $15 = Math_fround(Math_fround($21 - $8) / $19);
         HEAPF32[$3_1 + 240 >> 2] = Math_fround(Math_fround($16 - $18) * $15) + $18;
         HEAPF32[$3_1 + 236 >> 2] = Math_fround(Math_fround($24 - $10) * $15) + $10;
         HEAPF32[$3_1 + 232 >> 2] = Math_fround($15 * $19) + $8;
         HEAPF32[$3_1 + 228 >> 2] = Math_fround($15 * Math_fround($12 - $23)) + $23;
         HEAPF32[$3_1 + 224 >> 2] = Math_fround($15 * Math_fround($30 - $28)) + $28;
         $4_1 = 1;
         $2_1 = $22;
        }
        if (!$5_1) {
         HEAPF32[$2_1 + 16 >> 2] = $16;
         HEAPF32[$2_1 + 12 >> 2] = $24;
         HEAPF32[$2_1 + 8 >> 2] = $6_1;
         HEAPF32[$2_1 + 4 >> 2] = $12;
         HEAPF32[$2_1 >> 2] = $30;
         $4_1 = $4_1 + 1 | 0;
        }
        if (!($5_1 ^ $7 >= $21)) {
         $2_1 = ($3_1 + 224 | 0) + Math_imul($4_1, 20) | 0;
         $19 = Math_fround($7 - $6_1);
         $15 = Math_fround(Math_fround($21 - $6_1) / $19);
         HEAPF32[$2_1 + 16 >> 2] = Math_fround(Math_fround($13 - $16) * $15) + $16;
         HEAPF32[$2_1 + 12 >> 2] = Math_fround(Math_fround($14 - $24) * $15) + $24;
         HEAPF32[$2_1 + 8 >> 2] = Math_fround($15 * $19) + $6_1;
         HEAPF32[$2_1 + 4 >> 2] = Math_fround($15 * Math_fround($25 - $12)) + $12;
         HEAPF32[$2_1 >> 2] = Math_fround($15 * Math_fround($29 - $30)) + $30;
         $4_1 = $4_1 + 1 | 0;
        }
        if (!$11) {
         $2_1 = ($3_1 + 224 | 0) + Math_imul($4_1, 20) | 0;
         HEAPF32[$2_1 + 16 >> 2] = $13;
         HEAPF32[$2_1 + 12 >> 2] = $14;
         HEAPF32[$2_1 + 8 >> 2] = $7;
         HEAPF32[$2_1 + 4 >> 2] = $25;
         HEAPF32[$2_1 >> 2] = $29;
         $4_1 = $4_1 + 1 | 0;
        }
        if (!($11 ^ $8 >= $21)) {
         $2_1 = ($3_1 + 224 | 0) + Math_imul($4_1, 20) | 0;
         $12 = Math_fround($8 - $7);
         $6_1 = Math_fround(Math_fround($21 - $7) / $12);
         HEAPF32[$2_1 + 16 >> 2] = Math_fround(Math_fround($18 - $13) * $6_1) + $13;
         HEAPF32[$2_1 + 12 >> 2] = Math_fround(Math_fround($10 - $14) * $6_1) + $14;
         HEAPF32[$2_1 + 8 >> 2] = Math_fround($6_1 * $12) + $7;
         HEAPF32[$2_1 + 4 >> 2] = Math_fround($6_1 * Math_fround($23 - $25)) + $25;
         HEAPF32[$2_1 >> 2] = Math_fround($6_1 * Math_fround($28 - $29)) + $29;
         $4_1 = $4_1 + 1 | 0;
        }
        if ($9) {
         break block10
        }
        $2_1 = ($3_1 + 224 | 0) + Math_imul($4_1, 20) | 0;
        HEAPF32[$2_1 + 12 >> 2] = $10;
        HEAPF32[$2_1 + 8 >> 2] = $8;
        HEAPF32[$2_1 + 4 >> 2] = $23;
        HEAPF32[$2_1 >> 2] = $28;
        $4_1 = $4_1 + 1 | 0;
        $2_1 = $2_1 + 16 | 0;
       }
       HEAPF32[$2_1 >> 2] = $18;
       break block11;
      }
      if ($4_1) {
       break block11
      }
      $4_1 = HEAP32[$3_1 + 236 >> 2];
      $5_1 = $3_1 + 200 | 0;
      $2_1 = $5_1 + 8 | 0;
      HEAP32[$2_1 >> 2] = HEAP32[$3_1 + 232 >> 2];
      HEAP32[$2_1 + 4 >> 2] = $4_1;
      HEAP32[$5_1 + 16 >> 2] = HEAP32[$3_1 + 240 >> 2];
      $2_1 = HEAP32[$3_1 + 228 >> 2];
      HEAP32[$3_1 + 200 >> 2] = HEAP32[$3_1 + 224 >> 2];
      HEAP32[$3_1 + 204 >> 2] = $2_1;
      $4_1 = $22 + 8 | 0;
      $9 = HEAP32[$4_1 + 4 >> 2];
      $11 = $3_1 + 176 | 0;
      $2_1 = $11 + 8 | 0;
      HEAP32[$2_1 >> 2] = HEAP32[$4_1 >> 2];
      HEAP32[$2_1 + 4 >> 2] = $9;
      HEAP32[$11 + 16 >> 2] = HEAP32[$22 + 16 >> 2];
      $2_1 = HEAP32[$22 + 4 >> 2];
      HEAP32[$3_1 + 176 >> 2] = HEAP32[$22 >> 2];
      HEAP32[$3_1 + 180 >> 2] = $2_1;
      $17 = $3_1 + 152 | 0;
      HEAP32[$17 + 16 >> 2] = HEAP32[$20 + 16 >> 2];
      $4_1 = $20 + 8 | 0;
      $9 = HEAP32[$4_1 + 4 >> 2];
      $2_1 = $17 + 8 | 0;
      HEAP32[$2_1 >> 2] = HEAP32[$4_1 >> 2];
      HEAP32[$2_1 + 4 >> 2] = $9;
      $2_1 = HEAP32[$20 + 4 >> 2];
      HEAP32[$3_1 + 152 >> 2] = HEAP32[$20 >> 2];
      HEAP32[$3_1 + 156 >> 2] = $2_1;
      $6($5_1, $11, $17, $33);
      break block1;
     }
     $11 = Math_imul($4_1, 20);
     $9 = 0;
     $7 = HEAPF32[17618861];
     $6_1 = HEAPF32[17618862];
     $12 = HEAPF32[17618860];
     while (1) {
      $31 = $3_1 + 224 | 0;
      $2_1 = $31 + $9 | 0;
      $5_1 = $2_1 + 8 | 0;
      $8 = Math_fround(Math_fround(1.0) / HEAPF32[$5_1 >> 2]);
      HEAPF32[$5_1 >> 2] = $8;
      $5_1 = $2_1 + 16 | 0;
      $10 = Math_fround($8 * Math_fround(512.0));
      HEAPF32[$5_1 >> 2] = HEAPF32[$5_1 >> 2] * $10;
      $5_1 = $2_1 + 12 | 0;
      HEAPF32[$5_1 >> 2] = $10 * HEAPF32[$5_1 >> 2];
      $5_1 = $2_1 + 4 | 0;
      $8 = Math_fround($6_1 * $8);
      HEAPF32[$5_1 >> 2] = $7 - Math_fround($8 * HEAPF32[$5_1 >> 2]);
      HEAPF32[$2_1 >> 2] = Math_fround($8 * HEAPF32[$2_1 >> 2]) + $12;
      $9 = $9 + 20 | 0;
      if (($11 | 0) != ($9 | 0)) {
       continue
      }
      break;
     };
     $9 = HEAP32[$3_1 + 236 >> 2];
     $17 = $3_1 + 128 | 0;
     $2_1 = $17 + 8 | 0;
     HEAP32[$2_1 >> 2] = HEAP32[$3_1 + 232 >> 2];
     HEAP32[$2_1 + 4 >> 2] = $9;
     $9 = $31 + 16 | 0;
     HEAP32[$17 + 16 >> 2] = HEAP32[$9 >> 2];
     $2_1 = HEAP32[$3_1 + 228 >> 2];
     HEAP32[$3_1 + 128 >> 2] = HEAP32[$3_1 + 224 >> 2];
     HEAP32[$3_1 + 132 >> 2] = $2_1;
     $11 = $22 + 8 | 0;
     $5_1 = HEAP32[$11 + 4 >> 2];
     $31 = $3_1 + 104 | 0;
     $2_1 = $31 + 8 | 0;
     HEAP32[$2_1 >> 2] = HEAP32[$11 >> 2];
     HEAP32[$2_1 + 4 >> 2] = $5_1;
     HEAP32[$31 + 16 >> 2] = HEAP32[$22 + 16 >> 2];
     $2_1 = HEAP32[$22 + 4 >> 2];
     HEAP32[$3_1 + 104 >> 2] = HEAP32[$22 >> 2];
     HEAP32[$3_1 + 108 >> 2] = $2_1;
     $35 = $3_1 + 80 | 0;
     $11 = $20 + 16 | 0;
     HEAP32[$35 + 16 >> 2] = HEAP32[$11 >> 2];
     $2_1 = $20 + 8 | 0;
     $39 = HEAP32[$2_1 + 4 >> 2];
     $5_1 = $35 + 8 | 0;
     HEAP32[$5_1 >> 2] = HEAP32[$2_1 >> 2];
     HEAP32[$5_1 + 4 >> 2] = $39;
     $5_1 = HEAP32[$20 + 4 >> 2];
     HEAP32[$3_1 + 80 >> 2] = HEAP32[$20 >> 2];
     HEAP32[$3_1 + 84 >> 2] = $5_1;
     $6($17, $31, $35, $33);
     if (($4_1 | 0) <= 3) {
      break block1
     }
     $5_1 = HEAP32[$3_1 + 236 >> 2];
     $17 = $3_1 + 56 | 0;
     $4_1 = $17 + 8 | 0;
     HEAP32[$4_1 >> 2] = HEAP32[$3_1 + 232 >> 2];
     HEAP32[$4_1 + 4 >> 2] = $5_1;
     HEAP32[$17 + 16 >> 2] = HEAP32[$9 >> 2];
     $4_1 = HEAP32[$3_1 + 228 >> 2];
     HEAP32[$3_1 + 56 >> 2] = HEAP32[$3_1 + 224 >> 2];
     HEAP32[$3_1 + 60 >> 2] = $4_1;
     $9 = HEAP32[$2_1 + 4 >> 2];
     $5_1 = $3_1 + 32 | 0;
     $4_1 = $5_1 + 8 | 0;
     HEAP32[$4_1 >> 2] = HEAP32[$2_1 >> 2];
     HEAP32[$4_1 + 4 >> 2] = $9;
     HEAP32[$5_1 + 16 >> 2] = HEAP32[$11 >> 2];
     $2_1 = HEAP32[$20 + 4 >> 2];
     HEAP32[$3_1 + 32 >> 2] = HEAP32[$20 >> 2];
     HEAP32[$3_1 + 36 >> 2] = $2_1;
     $11 = $3_1 + 8 | 0;
     HEAP32[$11 + 16 >> 2] = HEAP32[$32 + 16 >> 2];
     $4_1 = $32 + 8 | 0;
     $9 = HEAP32[$4_1 + 4 >> 2];
     $2_1 = $11 + 8 | 0;
     HEAP32[$2_1 >> 2] = HEAP32[$4_1 >> 2];
     HEAP32[$2_1 + 4 >> 2] = $9;
     $2_1 = HEAP32[$32 + 4 >> 2];
     HEAP32[$3_1 + 8 >> 2] = HEAP32[$32 >> 2];
     HEAP32[$3_1 + 12 >> 2] = $2_1;
     $6($17, $5_1, $11, $33);
    }
    $0_1 = $0_1 + 1 | 0;
    if (($1_1 | 0) != ($0_1 | 0)) {
     continue
    }
    break;
   };
  }
  global$0 = $3_1 + 336 | 0;
 }
 
 function $6($0_1, $1_1, $2_1, $3_1) {
  var $4_1 = Math_fround(0), $5_1 = Math_fround(0), $6_1 = 0, $7 = 0, $8 = Math_fround(0), $9 = 0, $10 = Math_fround(0), $11 = 0, $12 = 0, $13 = Math_fround(0), $14 = Math_fround(0), $15 = 0, $16 = Math_fround(0), $17 = Math_fround(0), $18 = 0, $19 = Math_fround(0), $20 = Math_fround(0), $21 = 0, $22 = Math_fround(0), $23 = Math_fround(0), $24 = 0, $25 = Math_fround(0), $26 = Math_fround(0), $27 = Math_fround(0), $28 = 0, $29 = 0, $30 = 0, $31 = Math_fround(0), $32 = Math_fround(0), $33 = Math_fround(0), $34 = Math_fround(0), $35 = Math_fround(0), $36 = Math_fround(0), $37 = Math_fround(0), $38 = Math_fround(0), $39 = Math_fround(0), $40 = Math_fround(0), $41 = Math_fround(0), $42 = Math_fround(0), $43 = Math_fround(0), $44 = Math_fround(0), $45 = 0, $46 = 0, $47 = 0, $48 = Math_fround(0), $49 = 0, $50 = Math_fround(0), $51 = 0, $52 = 0, $53 = Math_fround(0), $54 = Math_fround(0), $55 = Math_fround(0), $56 = Math_fround(0), $57 = Math_fround(0), $58 = Math_fround(0), $59 = Math_fround(0), $60 = Math_fround(0), $61 = Math_fround(0), $62 = Math_fround(0), $63 = Math_fround(0), $64 = Math_fround(0), $65 = Math_fround(0), $66 = Math_fround(0), $67 = Math_fround(0), $68 = 0, $69 = 0, $70 = 0, $71 = 0, $72 = Math_fround(0), $73 = Math_fround(0), $74 = Math_fround(0), $75 = Math_fround(0), $76 = Math_fround(0), $77 = Math_fround(0), $78 = Math_fround(0), $79 = Math_fround(0), $80 = Math_fround(0), $81 = Math_fround(0), $82 = Math_fround(0), $83 = 0, $84 = Math_fround(0), $85 = Math_fround(0), $86 = 0, $87 = 0, $88 = Math_fround(0), $89 = 0, $90 = Math_fround(0), $91 = Math_fround(0), $92 = 0, $93 = 0, $94 = Math_fround(0), $95 = Math_fround(0), $96 = Math_fround(0), $97 = Math_fround(0), $98 = Math_fround(0), $99 = Math_fround(0), $100 = Math_fround(0), $101 = Math_fround(0), $102 = 0;
  block2 : {
   block1 : {
    if (HEAP32[17618871] == 2) {
     $8 = HEAPF32[$1_1 + 4 >> 2];
     $13 = HEAPF32[$0_1 + 4 >> 2];
     break block1;
    }
    $13 = HEAPF32[$0_1 + 4 >> 2];
    $4_1 = HEAPF32[$0_1 >> 2];
    $8 = HEAPF32[$1_1 + 4 >> 2];
    if (Math_fround(Math_fround(Math_fround(HEAPF32[$2_1 + 4 >> 2] - $13) * Math_fround(HEAPF32[$1_1 >> 2] - $4_1)) + Math_fround(Math_fround($4_1 - HEAPF32[$2_1 >> 2]) * Math_fround($8 - $13))) <= Math_fround(.009999999776482582)) {
     break block2
    }
   }
   if (!($8 >= $13)) {
    $6_1 = HEAP32[$1_1 >> 2];
    $7 = HEAP32[$1_1 + 4 >> 2];
    $11 = HEAP32[$0_1 + 4 >> 2];
    HEAP32[$1_1 >> 2] = HEAP32[$0_1 >> 2];
    HEAP32[$1_1 + 4 >> 2] = $11;
    HEAP32[$0_1 >> 2] = $6_1;
    HEAP32[$0_1 + 4 >> 2] = $7;
    $6_1 = $1_1 + 8 | 0;
    $11 = HEAP32[$6_1 >> 2];
    $12 = HEAP32[$6_1 + 4 >> 2];
    $7 = $0_1 + 8 | 0;
    $18 = HEAP32[$7 + 4 >> 2];
    HEAP32[$6_1 >> 2] = HEAP32[$7 >> 2];
    HEAP32[$6_1 + 4 >> 2] = $18;
    HEAP32[$7 >> 2] = $11;
    HEAP32[$7 + 4 >> 2] = $12;
    $6_1 = $1_1 + 16 | 0;
    $7 = HEAP32[$6_1 >> 2];
    $9 = $6_1;
    $6_1 = $0_1 + 16 | 0;
    HEAP32[$9 >> 2] = HEAP32[$6_1 >> 2];
    HEAP32[$6_1 >> 2] = $7;
    $8 = HEAPF32[$1_1 + 4 >> 2];
   }
   if (!(HEAPF32[$2_1 + 4 >> 2] >= $8)) {
    $6_1 = HEAP32[$2_1 >> 2];
    $7 = HEAP32[$2_1 + 4 >> 2];
    $11 = HEAP32[$1_1 + 4 >> 2];
    HEAP32[$2_1 >> 2] = HEAP32[$1_1 >> 2];
    HEAP32[$2_1 + 4 >> 2] = $11;
    HEAP32[$1_1 >> 2] = $6_1;
    HEAP32[$1_1 + 4 >> 2] = $7;
    $6_1 = $2_1 + 8 | 0;
    $11 = HEAP32[$6_1 >> 2];
    $12 = HEAP32[$6_1 + 4 >> 2];
    $7 = $1_1 + 8 | 0;
    $18 = HEAP32[$7 + 4 >> 2];
    HEAP32[$6_1 >> 2] = HEAP32[$7 >> 2];
    HEAP32[$6_1 + 4 >> 2] = $18;
    HEAP32[$7 >> 2] = $11;
    HEAP32[$7 + 4 >> 2] = $12;
    $6_1 = $2_1 + 16 | 0;
    $7 = HEAP32[$6_1 >> 2];
    $9 = $6_1;
    $6_1 = $1_1 + 16 | 0;
    HEAP32[$9 >> 2] = HEAP32[$6_1 >> 2];
    HEAP32[$6_1 >> 2] = $7;
    $8 = HEAPF32[$1_1 + 4 >> 2];
   }
   $22 = HEAPF32[$0_1 + 4 >> 2];
   if (!($8 >= $22)) {
    $6_1 = HEAP32[$1_1 >> 2];
    $7 = HEAP32[$1_1 + 4 >> 2];
    $11 = HEAP32[$0_1 + 4 >> 2];
    HEAP32[$1_1 >> 2] = HEAP32[$0_1 >> 2];
    HEAP32[$1_1 + 4 >> 2] = $11;
    HEAP32[$0_1 >> 2] = $6_1;
    HEAP32[$0_1 + 4 >> 2] = $7;
    $6_1 = $1_1 + 8 | 0;
    $11 = HEAP32[$6_1 >> 2];
    $12 = HEAP32[$6_1 + 4 >> 2];
    $7 = $0_1 + 8 | 0;
    $18 = HEAP32[$7 + 4 >> 2];
    HEAP32[$6_1 >> 2] = HEAP32[$7 >> 2];
    HEAP32[$6_1 + 4 >> 2] = $18;
    HEAP32[$7 >> 2] = $11;
    HEAP32[$7 + 4 >> 2] = $12;
    $6_1 = $1_1 + 16 | 0;
    $7 = HEAP32[$6_1 >> 2];
    $9 = $6_1;
    $6_1 = $0_1 + 16 | 0;
    HEAP32[$9 >> 2] = HEAP32[$6_1 >> 2];
    HEAP32[$6_1 >> 2] = $7;
    $22 = HEAPF32[$0_1 + 4 >> 2];
   }
   $6_1 = ~~Math_fround(Math_ceil($22));
   $7 = ($6_1 | 0) > 0 ? $6_1 : 0;
   $6_1 = HEAP32[17618859];
   $8 = HEAPF32[$2_1 + 4 >> 2];
   $11 = ~~Math_fround(Math_ceil($8));
   $52 = ($6_1 | 0) < ($11 | 0) ? $6_1 : $11;
   if (($7 | 0) >= ($52 | 0)) {
    break block2
   }
   $39 = HEAPF32[$1_1 >> 2];
   $25 = HEAPF32[$0_1 >> 2];
   $26 = Math_fround($39 - $25);
   $5_1 = Math_fround($8 - $22);
   $40 = HEAPF32[$1_1 + 4 >> 2];
   $23 = Math_fround($40 - $22);
   $13 = HEAPF32[$2_1 >> 2];
   $27 = Math_fround($13 - $25);
   $4_1 = Math_fround(Math_fround($26 * $5_1) - Math_fround($23 * $27));
   if (Math_fround(Math_abs($4_1)) < Math_fround(.03500000014901161)) {
    break block2
   }
   $31 = HEAPU8[70475480] ? Math_fround(50.0) : Math_fround(0.0);
   $41 = HEAPF32[$0_1 + 16 >> 2];
   $16 = Math_fround(HEAPF32[$2_1 + 16 >> 2] - $41);
   $17 = Math_fround(HEAPF32[$1_1 + 16 >> 2] - $41);
   $4_1 = Math_fround(Math_fround(1.0) / $4_1);
   $53 = Math_fround(Math_fround(Math_fround($16 * $26) - Math_fround($17 * $27)) * $4_1);
   $42 = HEAPF32[$0_1 + 12 >> 2];
   $19 = Math_fround(HEAPF32[$2_1 + 12 >> 2] - $42);
   $14 = Math_fround(HEAPF32[$1_1 + 12 >> 2] - $42);
   $54 = Math_fround(Math_fround(Math_fround($19 * $26) - Math_fround($14 * $27)) * $4_1);
   $43 = HEAPF32[$0_1 + 8 >> 2];
   $10 = Math_fround(HEAPF32[$2_1 + 8 >> 2] - $43);
   $20 = Math_fround(HEAPF32[$1_1 + 8 >> 2] - $43);
   $44 = Math_fround(Math_fround(Math_fround($10 * $26) - Math_fround($20 * $27)) * $4_1);
   $32 = Math_fround(Math_fround(Math_fround($17 * $5_1) - Math_fround($16 * $23)) * $4_1);
   $33 = Math_fround(Math_fround(Math_fround($14 * $5_1) - Math_fround($19 * $23)) * $4_1);
   $19 = Math_fround(Math_fround(Math_fround($20 * $5_1) - Math_fround($10 * $23)) * $4_1);
   $55 = HEAPF32[17618875];
   $18 = ~~HEAPF32[$3_1 + 72 >> 2];
   $72 = ($18 | 0) == 20 ? Math_fround(1.5999999595806003e-03) : $55;
   $73 = Math_fround(Math_fround(1.0) / $23);
   $74 = Math_fround(Math_fround(1.0) / $5_1);
   $75 = Math_fround($13 - $39);
   $4_1 = HEAPF32[17618862];
   $20 = Math_fround(Math_fround(1.0) / $4_1);
   $76 = Math_fround(Math_fround(1.0) / Math_fround($8 - $40));
   $56 = HEAPF32[$3_1 + 68 >> 2];
   $77 = Math_fround($56 * Math_fround(255.0));
   $57 = HEAPF32[$3_1 + 64 >> 2];
   $78 = Math_fround($57 * Math_fround(255.0));
   $58 = HEAPF32[$3_1 + 60 >> 2];
   $79 = Math_fround($58 * Math_fround(255.0));
   $34 = HEAPF32[17618866];
   $80 = Math_fround($34 * Math_fround(8.0));
   $35 = HEAPF32[17618867];
   $81 = Math_fround($35 * Math_fround(8.0));
   $82 = Math_fround(HEAPF32[17618863] + Math_fround(32.0));
   $11 = HEAP32[17618858];
   $28 = Math_imul($11, $7);
   $45 = $28 + 1 | 0;
   $83 = Math_imul($18, 1398100) + 34124832 | 0;
   $59 = HEAPF32[17618868];
   $60 = HEAPF32[17618869];
   $61 = HEAPF32[17618861];
   $4_1 = Math_fround(Math_fround(Math_fround($59 * $4_1) / $60) + $61);
   $84 = Math_fround($4_1 + $4_1);
   $62 = HEAPF32[17618874];
   $63 = HEAPF32[17618873];
   $64 = HEAPF32[17618872];
   $85 = HEAPF32[17618865];
   $65 = HEAPF32[17618860];
   $86 = ($18 | 0) != 15;
   $87 = $18 - 14 | 0;
   while (1) {
    $5_1 = Math_fround($7 >>> 0);
    $4_1 = Math_fround($5_1 - $22);
    $8 = Math_fround(Math_fround(Math_fround($27 * $4_1) * $74) + $25);
    if ($4_1 >= $23) {
     $36 = Math_fround(Math_fround(Math_fround(Math_fround($5_1 - $40) * $75) * $76) + $39)
    } else {
     $36 = Math_fround(Math_fround(Math_fround($26 * $4_1) * $73) + $25)
    }
    $17 = $36;
    $0_1 = ~~Math_fround(Math_ceil(Math_fround(Math_min($8, $17))));
    $1_1 = ($0_1 | 0) > 0 ? $0_1 : 0;
    $0_1 = ~~Math_fround(Math_ceil(Math_fround(Math_max($8, $17))));
    $46 = ($0_1 | 0) > ($11 | 0) ? $11 : $0_1;
    if (($1_1 | 0) < ($46 | 0)) {
     $8 = Math_fround(Math_fround($1_1 >>> 0) - $25);
     $37 = Math_fround(Math_fround(Math_fround($4_1 * $53) + $41) + Math_fround($8 * $32));
     $38 = Math_fround(Math_fround(Math_fround($4_1 * $54) + $42) + Math_fround($8 * $33));
     $8 = Math_fround(Math_fround(Math_fround($4_1 * $44) + $43) + Math_fround($8 * $19));
     $88 = Math_fround($84 - $5_1);
     $89 = Math_imul($7, $11);
     $4_1 = Math_fround($60 + Math_fround(Math_fround($59 * Math_fround($5_1 - $61)) * $20));
     $66 = Math_fround($35 * $4_1);
     $67 = Math_fround($34 * $4_1);
     while (1) {
      $12 = $46 - $1_1 | 0;
      $6_1 = ($12 | 0) >= 12 ? 12 : $12;
      block11 : {
       block9 : {
        $4_1 = Math_fround($31 + $8);
        $2_1 = $1_1 + $89 | 0;
        if ($4_1 > HEAPF32[($2_1 << 2) + 24900640 >> 2]) {
         break block9
        }
        $0_1 = 1;
        block10 : {
         if (($12 | 0) == 1) {
          break block10
         }
         $3_1 = $6_1 - 1 | 0;
         if (Math_fround(Math_fround(Math_fround($19 * Math_fround($3_1 | 0)) + $8) + $31) > HEAPF32[($2_1 + $3_1 << 2) + 24900640 >> 2]) {
          break block9
         }
         if (($12 | 0) < 2) {
          break block10
         }
         $3_1 = ($6_1 | 0) <= 2 ? 2 : $6_1;
         $2_1 = ($1_1 + $45 << 2) + 24900640 | 0;
         while (1) {
          if (HEAPF32[$2_1 >> 2] < Math_fround($4_1 + Math_fround($19 * Math_fround($0_1 >>> 0)))) {
           break block10
          }
          $2_1 = $2_1 + 4 | 0;
          $0_1 = $0_1 + 1 | 0;
          if (($3_1 | 0) != ($0_1 | 0)) {
           continue
          }
          break;
         };
         $0_1 = $3_1;
        }
        $1_1 = $0_1 + $1_1 | 0;
        $13 = Math_fround($0_1 >>> 0);
        $8 = Math_fround(Math_fround($19 * $13) + $8);
        break block11;
       }
       $16 = Math_fround(Math_fround(1.0) / $8);
       block13 : {
        if (!$86) {
         if (($12 | 0) <= 0) {
          break block13
         }
         $4_1 = Math_fround(Math_min(Math_fround($55 * $16), Math_fround(.8500000238418579)));
         $5_1 = Math_fround(Math_fround(1.0) - $4_1);
         $2_1 = ~~Math_fround(Math_min(Math_fround(Math_max(Math_fround(Math_fround($78 * $5_1) + Math_fround($63 * $4_1)), Math_fround(0.0))), Math_fround(255.0))) << 8 | ~~Math_fround(Math_min(Math_fround(Math_max(Math_fround(Math_fround($79 * $5_1) + Math_fround($4_1 * $64)), Math_fround(0.0))), Math_fround(255.0))) | ~~Math_fround(Math_min(Math_fround(Math_max(Math_fround(Math_fround($77 * $5_1) + Math_fround($62 * $4_1)), Math_fround(0.0))), Math_fround(255.0))) << 16 | -16777216;
         $3_1 = $1_1 + $6_1 | 0;
         $0_1 = $1_1 + $28 << 2;
         while (1) {
          $4_1 = Math_fround($8 + $31);
          $12 = $0_1 + 24900640 | 0;
          if (!($4_1 <= HEAPF32[$12 >> 2])) {
           HEAP32[$0_1 + 1048608 >> 2] = $2_1;
           HEAPF32[$12 >> 2] = $4_1;
          }
          $0_1 = $0_1 + 4 | 0;
          $8 = Math_fround($8 + $19);
          $1_1 = $1_1 + 1 | 0;
          if (($3_1 | 0) > ($1_1 | 0)) {
           continue
          }
          break;
         };
         break block13;
        }
        $13 = Math_fround($16 * $38);
        $17 = Math_fround($16 * $37);
        $4_1 = Math_fround(Math_fround(Math_max(Math_fround(Math_fround(Math_abs(Math_fround($33 - Math_fround($13 * $19)))) + Math_fround(Math_abs(Math_fround($32 - Math_fround($17 * $19))))), Math_fround(Math_fround(Math_abs(Math_fround($54 - Math_fround($13 * $44)))) + Math_fround(Math_abs(Math_fround($53 - Math_fround($17 * $44))))))) * $16);
        block16 : {
         if ($4_1 <= Math_fround(2.200000047683716)) {
          $2_1 = 0;
          $3_1 = 0;
          $0_1 = 512;
          break block16;
         }
         $5_1 = Math_fround($4_1 * Math_fround(.5));
         if ($5_1 <= Math_fround(2.200000047683716)) {
          $3_1 = 1;
          $2_1 = 262144;
          $4_1 = $5_1;
          $0_1 = 256;
          break block16;
         }
         $5_1 = Math_fround($4_1 * Math_fround(.25));
         if ($5_1 <= Math_fround(2.200000047683716)) {
          $3_1 = 2;
          $2_1 = 327680;
          $4_1 = $5_1;
          $0_1 = 128;
          break block16;
         }
         $5_1 = Math_fround($4_1 * Math_fround(.125));
         if ($5_1 <= Math_fround(2.200000047683716)) {
          $3_1 = 3;
          $2_1 = 344064;
          $4_1 = $5_1;
          $0_1 = 64;
          break block16;
         }
         $5_1 = Math_fround($4_1 * Math_fround(.0625));
         if ($5_1 <= Math_fround(2.200000047683716)) {
          $3_1 = 4;
          $2_1 = 348160;
          $4_1 = $5_1;
          $0_1 = 32;
          break block16;
         }
         $5_1 = Math_fround($4_1 * Math_fround(.03125));
         if ($5_1 <= Math_fround(2.200000047683716)) {
          $3_1 = 5;
          $2_1 = 349184;
          $4_1 = $5_1;
          $0_1 = 16;
          break block16;
         }
         $5_1 = Math_fround($4_1 * Math_fround(.015625));
         if ($5_1 <= Math_fround(2.200000047683716)) {
          $3_1 = 6;
          $2_1 = 349440;
          $4_1 = $5_1;
          $0_1 = 8;
          break block16;
         }
         $5_1 = Math_fround($4_1 * Math_fround(.0078125));
         if ($5_1 <= Math_fround(2.200000047683716)) {
          $3_1 = 7;
          $2_1 = 349504;
          $4_1 = $5_1;
          $0_1 = 4;
          break block16;
         }
         $4_1 = Math_fround($4_1 * Math_fround(.00390625));
         $3_1 = 8;
         $2_1 = 349520;
         $0_1 = 2;
        }
        if (($12 | 0) <= 0) {
         break block13
        }
        $5_1 = Math_fround($6_1 - 1 | 0);
        $14 = Math_fround(Math_fround(1.0) / Math_fround(Math_fround($19 * $5_1) + $8));
        $10 = ($12 | 0) > 1 ? Math_fround(Math_fround(1.0) / $5_1) : Math_fround(0.0);
        $90 = Math_fround(Math_fround(Math_fround($14 * Math_fround(Math_fround($32 * $5_1) + $37)) - $17) * $10);
        $91 = Math_fround(Math_fround(Math_fround($14 * Math_fround(Math_fround($33 * $5_1) + $38)) - $13) * $10);
        $92 = $1_1 + $6_1 | 0;
        $93 = 9 - $3_1 | 0;
        $12 = $0_1 - 1 | 0;
        $94 = Math_fround(Math_fround($80 * $16) * $20);
        $95 = Math_fround(Math_fround($81 * $16) * $20);
        $47 = ($2_1 << 2) + $83 | 0;
        $5_1 = Math_fround(Math_min(Math_fround($72 * $16), Math_fround(.8500000238418579)));
        $14 = Math_fround(Math_fround(1.0) - $5_1);
        $96 = Math_fround($14 * $56);
        $97 = Math_fround($14 * $57);
        $98 = Math_fround($14 * $58);
        $99 = Math_fround($62 * $5_1);
        $100 = Math_fround($63 * $5_1);
        $101 = Math_fround($64 * $5_1);
        $0_1 = $1_1 + $28 << 2;
        $48 = Math_fround(Math_min(Math_fround($16 * Math_fround(.020999999716877937)), Math_fround(.3199999928474426)));
        $102 = !$3_1 & $4_1 < Math_fround(1.7000000476837158);
        $49 = ~~Math_fround(Math_min(Math_fround(Math_max(Math_fround(Math_fround($16 * Math_fround(4.800000190734863)) + Math_fround(-345.6000061035156)), Math_fround(0.0))), Math_fround(255.0)));
        $68 = 256 - $49 | 0;
        $5_1 = Math_fround(Math_fround(Math_fround($1_1 | 0) - $65) * $20);
        $4_1 = Math_fround(Math_fround($82 + Math_fround(Math_fround(Math_fround($5_1 * $35) + $67) * $16)) * Math_fround(8.0));
        $50 = Math_fround(Math_fround(Math_fround(Math_fround($66 - Math_fround($5_1 * $34)) * $16) + $85) * Math_fround(8.0));
        while (1) {
         $5_1 = Math_fround($8 + $31);
         $69 = $0_1 + 24900640 | 0;
         block24 : {
          if ($5_1 <= HEAPF32[$69 >> 2]) {
           break block24
          }
          $29 = $12 & ~~Math_fround($13 + Math_fround(65536.0)) >> $3_1;
          $30 = $29 << 2;
          $24 = $12 & ~~Math_fround($17 + Math_fround(65536.0)) >> $3_1;
          $2_1 = HEAP32[$30 + (($24 << $93 << 2) + $47 | 0) >> 2];
          if ($102) {
           $15 = ~~Math_fround($13 * Math_fround(256.0)) & 255;
           $9 = 256 - $15 | 0;
           $51 = ~~Math_fround($17 * Math_fround(256.0)) & 255;
           $70 = 256 - $51 | 0;
           $71 = (($12 & $24 + 1) << 11) + $47 | 0;
           $29 = ($12 & $29 + 1) << 2;
           $21 = HEAP32[$71 + $29 >> 2];
           $30 = HEAP32[$30 + $71 >> 2];
           $24 = HEAP32[$29 + (($24 << 11) + $47 | 0) >> 2];
           $2_1 = Math_imul($51, Math_imul($15, $21 & 16711935) + Math_imul($9, $30 & 16711935) >>> 8 & 16711935) + Math_imul($70, Math_imul($15, $24 & 16711935) + Math_imul($9, $2_1 & 16711935) >>> 8 & 16711935) >>> 8 & 16711935 | Math_imul($51, Math_imul($15, $21 & 65280) + Math_imul($9, $30 & 65280) >>> 8 & 65280) + Math_imul($70, Math_imul($15, $24 & 65280) + Math_imul($9, $2_1 & 65280) >>> 8 & 65280) >>> 8 & 65280;
          }
          block27 : {
           switch ($87 | 0) {
           case 0:
            $9 = $0_1 + 1048608 | 0;
            $15 = HEAP32[$9 >> 2];
            $21 = $9;
            $2_1 = (Math_imul(($2_1 ^ -1) & 255, 6) >>> 0) / 10 | 0;
            $9 = 256 - $2_1 | 0;
            HEAP32[$21 >> 2] = Math_imul($9, $15 & 16711935) + Math_imul($2_1, 589831) >>> 8 & 16711935 | Math_imul($9, $15 & 65280) + ($2_1 << 11) >>> 8 & 65280 | -16777216;
            break block24;
           case 7:
            $9 = $0_1 + 1048608 | 0;
            $15 = HEAP32[$9 >> 2];
            $21 = $9;
            $2_1 = (Math_imul($2_1 & 255, 3) >>> 0) / 5 | 0;
            $9 = 256 - $2_1 | 0;
            HEAP32[$21 >> 2] = Math_imul($9, $15 & 16711935) + Math_imul($2_1, 15925493) >>> 8 & 16711935 | Math_imul($9, $15 & 65280) + Math_imul($2_1, 63744) >>> 8 & 65280 | -16777216;
            break block24;
           default:
            break block27;
           };
          }
          HEAPF32[$69 >> 2] = $5_1;
          $15 = $2_1 & 255;
          $5_1 = Math_fround($98 * Math_fround($15 >>> 0));
          $14 = Math_fround($96 * Math_fround(($2_1 >>> 16 & 255) >>> 0));
          $10 = Math_fround($97 * Math_fround(($2_1 >>> 8 & 255) >>> 0));
          block29 : {
           if (($18 | 0) != 6) {
            break block29
           }
           $2_1 = HEAP32[((~~$50 << 9 & 261632 | ~~$4_1 & 511) << 2) + 23852064 >> 2];
           $5_1 = Math_fround(Math_fround($5_1 * Math_fround(6.2500000931322575e-03)) * Math_fround(($2_1 & 255) >>> 0));
           $14 = Math_fround(Math_fround($14 * Math_fround(6.2500000931322575e-03)) * Math_fround(($2_1 >>> 16 & 255) >>> 0));
           $10 = Math_fround(Math_fround($10 * Math_fround(6.2500000931322575e-03)) * Math_fround(($2_1 >>> 8 & 255) >>> 0));
           $2_1 = ~~Math_fround($88 + Math_fround(Math_fround($15 - 98 | 0) * Math_fround(.18000000715255737)));
           if (($2_1 | 0) <= 0) {
            break block29
           }
           if (($2_1 | 0) >= ($7 | 0)) {
            break block29
           }
           $2_1 = HEAP32[(Math_imul($2_1, $11) + $1_1 << 2) + 1048608 >> 2];
           $5_1 = Math_fround(Math_fround(Math_fround(Math_fround(($2_1 & 255) >>> 0) - $5_1) * $48) + $5_1);
           $14 = Math_fround(Math_fround(Math_fround(Math_fround(($2_1 >>> 16 & 255) >>> 0) - $14) * $48) + $14);
           $10 = Math_fround(Math_fround(Math_fround(Math_fround(($2_1 >>> 8 & 255) >>> 0) - $10) * $48) + $10);
          }
          $10 = Math_fround($100 + $10);
          $5_1 = Math_fround($101 + $5_1);
          $14 = Math_fround($99 + $14);
          $21 = $0_1 + 1048608 | 0;
          $2_1 = ~~Math_fround(Math_min(Math_fround(Math_max($5_1, Math_fround(0.0))), Math_fround(255.0))) | ~~Math_fround(Math_min(Math_fround(Math_max($10, Math_fround(0.0))), Math_fround(255.0))) << 8 | ~~Math_fround(Math_min(Math_fround(Math_max($14, Math_fround(0.0))), Math_fround(255.0))) << 16;
          block31 : {
           if (($18 | 0) != 20) {
            break block31
           }
           $36 = $10;
           $10 = Math_fround(Math_fround(Math_fround($1_1 | 0) - $65) * $20);
           $10 = Math_fround(Math_fround(Math_fround($10 * $35) + $67) + Math_fround(Math_fround($66 - Math_fround($10 * $34)) * Math_fround(.4749999940395355)));
           $10 = Math_fround(Math_fround(Math_fround($15 + 12 >>> 0) * Math_fround(.8999999761581421)) / Math_fround(Math_fround(Math_fround($10 * $10) * Math_fround(34.0)) + Math_fround(1.0)));
           $15 = ~~Math_fround(Math_min(Math_fround(Math_max(Math_fround($36 + Math_fround($10 * Math_fround(.5199999809265137))), Math_fround(0.0))), Math_fround(255.0))) << 8 | ~~Math_fround(Math_min(Math_fround(Math_max(Math_fround($5_1 + $10), Math_fround(0.0))), Math_fround(255.0)));
           $2_1 = $15 | ~~Math_fround(Math_min(Math_fround(Math_max(Math_fround($14 + Math_fround($10 * Math_fround(.20000000298023224))), Math_fround(0.0))), Math_fround(255.0))) << 16;
           if ($16 <= Math_fround(72.0)) {
            break block31
           }
           $9 = HEAP32[$0_1 + 1048608 >> 2];
           $2_1 = Math_imul($9 & 65280, $49) + Math_imul($15 & 65280, $68) >>> 8 & 65280 | Math_imul($9 & 16711935, $49) + Math_imul($2_1 & 16711935, $68) >>> 8 & 16711935;
          }
          HEAP32[$21 >> 2] = $2_1 | -16777216;
         }
         $0_1 = $0_1 + 4 | 0;
         $50 = Math_fround($50 - $94);
         $4_1 = Math_fround($4_1 + $95);
         $17 = Math_fround($17 + $90);
         $13 = Math_fround($13 + $91);
         $8 = Math_fround($8 + $19);
         $1_1 = $1_1 + 1 | 0;
         if (($92 | 0) > ($1_1 | 0)) {
          continue
         }
         break;
        };
       }
       $13 = Math_fround($6_1 | 0);
      }
      $37 = Math_fround(Math_fround($13 * $32) + $37);
      $38 = Math_fround(Math_fround($13 * $33) + $38);
      if (($1_1 | 0) < ($46 | 0)) {
       continue
      }
      break;
     };
    }
    $28 = $11 + $28 | 0;
    $45 = $11 + $45 | 0;
    $7 = $7 + 1 | 0;
    if (($52 | 0) != ($7 | 0)) {
     continue
    }
    break;
   };
  }
 }
 
 bufferView = HEAPU8;
 initActiveSegments(imports);
 function __wasm_memory_size() {
  return buffer.byteLength >> 16;
 }
 
 function __wasm_memory_grow(pagesToAdd) {
  pagesToAdd = pagesToAdd | 0;
  var oldPages = __wasm_memory_size() | 0;
  var newPages = oldPages + pagesToAdd | 0;
  if ((oldPages < newPages) && (newPages < 65536)) {
   var newBuffer = new ArrayBuffer(newPages << 16);
   var newHEAP8 = new Int8Array(newBuffer);
   newHEAP8.set(HEAP8);
   HEAP8 = new Int8Array(newBuffer);
   HEAP16 = new Int16Array(newBuffer);
   HEAP32 = new Int32Array(newBuffer);
   HEAPU8 = new Uint8Array(newBuffer);
   HEAPU16 = new Uint16Array(newBuffer);
   HEAPU32 = new Uint32Array(newBuffer);
   HEAPF32 = new Float32Array(newBuffer);
   HEAPF64 = new Float64Array(newBuffer);
   buffer = newBuffer;
   bufferView = HEAPU8;
  }
  return oldPages;
 }
 
 return {
  "memory": Object.create(Object.prototype, {
   "grow": {
    "value": __wasm_memory_grow
   }, 
   "buffer": {
    "get": function () {
     return buffer;
    }
    
   }
  }), 
  "data": $0, 
  "bake": $1, 
  "start": $2, 
  "viewmodel": $3, 
  "studio": $4, 
  "render": $5
 };
}

return asmFunc({})
}
