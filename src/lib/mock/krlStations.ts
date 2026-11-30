import type { KrlLineId } from '../map/krlLines';

/**
 * Stations per KRL line. Source: the KAI Commuter route map and the GAPEKA 2026 timetables.
 * Coordinates for these names are in krlCoordinates.json ((c) OpenStreetMap contributors, ODbL).
 */
export const KRL_STATION_LINES: { lineId: KrlLineId; line: string; stations: string[] }[] = [
  {
    lineId: 'bogor',
    line: 'Lin Bogor',
    stations: [
      'Jakarta Kota', 'Jayakarta', 'Mangga Besar', 'Sawah Besar', 'Juanda', 'Gondangdia', 'Cikini',
      'Manggarai', 'Tebet', 'Cawang', 'Duren Kalibata', 'Pasar Minggu Baru', 'Pasar Minggu',
      'Tanjung Barat', 'Lenteng Agung', 'Universitas Pancasila', 'Universitas Indonesia',
      'Pondok Cina', 'Depok Baru', 'Depok', 'Citayam', 'Bojong Gede', 'Cilebut', 'Bogor',
      'Pondok Rajeg', 'Cibinong', 'Nambo',
    ],
  },
  {
    lineId: 'cikarang',
    line: 'Lin Cikarang',
    stations: [
      'Cikarang', 'Metland Telaga Murni', 'Cibitung', 'Tambun', 'Bekasi Timur', 'Bekasi', 'Kranji',
      'Cakung', 'Klender Baru', 'Buaran', 'Klender', 'Jatinegara', 'Matraman', 'Manggarai',
      'Sudirman', 'BNI City', 'Tanah Abang', 'Duri', 'Angke', 'Kampung Bandan', 'Rajawali',
      'Kemayoran', 'Pasar Senen', 'Gang Sentiong', 'Kramat', 'Pondok Jati',
    ],
  },
  {
    lineId: 'rangkasbitung',
    line: 'Lin Rangkasbitung',
    stations: [
      'Tanah Abang', 'Palmerah', 'Kebayoran', 'Pondok Ranji', 'Jurang Mangu', 'Sudimara',
      'Rawa Buntu', 'Serpong', 'Cisauk', 'Cicayur', 'Jatake', 'Parung Panjang', 'Cilejit', 'Daru',
      'Tenjo', 'Tigaraksa', 'Cikoya', 'Maja', 'Citeras', 'Rangkasbitung',
    ],
  },
  {
    lineId: 'tangerang',
    line: 'Lin Tangerang',
    stations: [
      'Duri', 'Grogol', 'Pesing', 'Taman Kota', 'Bojong Indah', 'Rawa Buaya', 'Kalideres', 'Poris',
      'Batu Ceper', 'Tanah Tinggi', 'Tangerang',
    ],
  },
  {
    lineId: 'tanjung_priok',
    line: 'Lin Tanjung Priok',
    stations: ['Jakarta Kota', 'Kampung Bandan', 'Ancol', 'Tanjung Priok'],
  },
  {
    lineId: 'merak',
    line: 'Lin Merak',
    stations: [
      'Rangkasbitung', 'Jambu Baru', 'Catang', 'Cikeusal', 'Walantaka', 'Serang', 'Karangantu',
      'Tonjong Baru', 'Cilegon', 'Krenceng', 'Merak',
    ],
  },
];
