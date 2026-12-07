/**
 * Enam periode observasi yang dipakai konsisten di seluruh dashboard.
 * Kode periode (J17, O17, ...) menjadi kunci pencocokan dataset, filter,
 * sumbu grafik, dan pilihan peta.
 *
 * Catatan: `status` menggambarkan ketersediaan data di aplikasi, bukan
 * hasil penelitian. Selama katalog dataset kosong, seluruh periode
 * berstatus "awaiting".
 */

export const periods = [
  {
    code: 'J17',
    label: 'Juli 2017',
    month: 7,
    year: 2017,
    season: 'Musim kemarau (Juli)',
    isoDate: '2017-07',
    status: 'awaiting',
  },
  {
    code: 'O17',
    label: 'Oktober 2017',
    month: 10,
    year: 2017,
    season: 'Musim hujan (Oktober)',
    isoDate: '2017-10',
    status: 'awaiting',
  },
  {
    code: 'J21',
    label: 'Juli 2021',
    month: 7,
    year: 2021,
    season: 'Musim kemarau (Juli)',
    isoDate: '2021-07',
    status: 'awaiting',
  },
  {
    code: 'O21',
    label: 'Oktober 2021',
    month: 10,
    year: 2021,
    season: 'Musim hujan (Oktober)',
    isoDate: '2021-10',
    status: 'awaiting',
  },
  {
    code: 'J26',
    label: 'Juli 2026',
    month: 7,
    year: 2026,
    season: 'Musim kemarau (Juli)',
    isoDate: '2026-07',
    status: 'awaiting',
  },
  {
    code: 'O26',
    label: 'Oktober 2026',
    month: 10,
    year: 2026,
    season: 'Musim hujan (Oktober)',
    isoDate: '2026-10',
    status: 'awaiting',
  },
];

export const periodCodes = periods.map((period) => period.code);

export function getPeriod(code) {
  return periods.find((period) => period.code === code) ?? null;
}

export function getPeriodLabel(code) {
  return getPeriod(code)?.label ?? 'Periode tidak dikenal';
}

/** Kelompokkan periode per tahun observasi untuk tampilan deret. */
export function groupPeriodsByYear() {
  return periods.reduce((groups, period) => {
    const group = groups.find((entry) => entry.year === period.year);
    if (group) {
      group.periods.push(period);
    } else {
      groups.push({ year: period.year, periods: [period] });
    }
    return groups;
  }, []);
}
