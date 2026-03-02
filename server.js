import express from 'express';
import { createReadStream } from 'fs';
import csv from 'csv-parser';

const app = express();
const PORT = 3000;
const FILE_PATH = 'LE.txt';

let spareParts = [];

// Funktsioon andmete mällu laadimiseks
function loadCSV() {
    const startTime = Date.now();
    const tempParts = []; // Kasutame ajutist massiivi laadimise ajal

    createReadStream(FILE_PATH, { encoding: 'utf-8' })
        .pipe(csv({ separator: '\t', headers: false }))
        .on('data', (row) => {
            const values = Object.values(row);

            // Teeme andmed korda (eemaldame jutumärgid ja asendame komad)
            let part = {
                id: values[0]?.replace(/"/g, '') || '',
                name: values[1]?.replace(/"/g, '') || '',
                amount: values[2]?.replace(/"/g, '') || '0',
                warehouse1: values[3]?.replace(/"/g, '') || '0',
                warehouse2: values[4]?.replace(/"/g, '') || '0',
                warehouse3: values[5]?.replace(/"/g, '') || '0',
                warehouse4: values[6]?.replace(/"/g, '') || '0',
                warehouses: values[7]?.replace(/"/g, '') || '0',
                price_without_vat: values[8]?.replace(/"/g, '') || '0',
                type: values[9]?.replace(/"/g, '').replace(',', '.') || '0',
                price_with_vat: values[10]?.replace(/"/g, '') || ''
            };
            tempParts.push(part);
        })
        .on('end', () => {
            spareParts = tempParts;
            console.log(`CSV laaditud: ${spareParts.length} rida, aeg: ${(Date.now() - startTime) / 1000}s`);
        })
        .on('error', (err) => {
            console.error('Viga faili lugemisel:', err);
        });
}

loadCSV();

// Peamine API endpoint
app.get('/spare-parts', (req, res) => {
    // 1. Võtame query parameetrid
    const { name, sn, sort, page = 1 } = req.query;
    const limit = 30; // 30 tulemust lehel (Nõue hindele 5)

    let results = spareParts; // Viitame algsetele andmetele (mälu säästmiseks)

    // 2. FILTREERIMINE (Hinne 4)
    if (name || sn) {
        results = results.filter(part => {
            const matchesName = name ? part.name.toLowerCase().includes(name.toLowerCase()) : true;
            const matchesSN = sn ? part.id.includes(sn) : true;
            return matchesName && matchesSN;
        });
    }

    // 3. SORTEERIMINE (Lisaülesanne)
    if (sort) {
        const isDescending = sort.startsWith('-');
        const column = isDescending ? sort.substring(1) : sort;

        // Teeme koopia ainult siis, kui sorteerime, et mitte rikkuda algset järjekorda mälus
        results = [...results].sort((a, b) => {
            let valA = a[column];
            let valB = b[column];

            // Hinna või koguse puhul võrdleme numbreid
            if (column.includes('price') || column.includes('warehouse') || column === 'amount') {
                valA = parseFloat(valA.toString().replace(',', '.')) || 0;
                valB = parseFloat(valB.toString().replace(',', '.')) || 0;
            }

            if (valA < valB) return isDescending ? 1 : -1;
            if (valA > valB) return isDescending ? -1 : 1;
            return 0;
        });
    }

    // 4. PAGINATSIOON (Hinne 5)
    const totalResults = results.length;
    const totalPages = Math.ceil(totalResults / limit);
    const currentPage = parseInt(page) > 0 ? parseInt(page) : 1;

    const startIndex = (currentPage - 1) * limit;
    const endIndex = startIndex + limit;

    const paginatedData = results.slice(startIndex, endIndex);

    // 5. VASTUS
    res.json({
        info: {
            total_items: totalResults,
            total_pages: totalPages,
            current_page: currentPage,
            items_per_page: limit
        },
        data: paginatedData
    });
});

app.get('/reload', (req, res) => {
    loadCSV();
    res.json({ message: 'Andmete värskendamine algas...' });
});

app.listen(PORT, () => {
    console.log(`Server töötab: http://localhost:${PORT}`);
    console.log(`Kasuta näiteks: http://localhost:${PORT}/spare-parts?name=polt&sort=-price_without_vat&page=1`);
});
