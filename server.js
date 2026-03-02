import express from 'express';
import { createReadStream } from 'fs';
import csv from 'csv-parser';

const app = express();
const PORT = 3000;
const FILE_PATH = 'LE.txt'; 

let spareParts = [];


function loadCSV() {
    spareParts = []; 

    createReadStream(FILE_PATH, { encoding: 'utf-8' })
        .pipe(csv({ separator: '\t', headers: false })) 
        .on('data', (row) => {
            const values = Object.values(row); 

            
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

            spareParts.push(part);
        })
        .on('end', () => {
            console.log('CSV file on laaditud alla mälus.');
        })
        .on('error', (err) => {
            console.error('Error reading file:', err);
        });
}


loadCSV();


app.get('/spare-parts', (req, res) => {
    res.json(spareParts);
});


app.get('/reload', (req, res) => {
    loadCSV();
    res.json({ message: 'CSV file on laaditud.' });
});


app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
