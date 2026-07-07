const express = require('express');
const {
  getAllRecords,
  getRecordById,
  updateRecord,
  deleteRecord
} = require('../controllers/historyController');

const router = express.Router();

router.get('/', getAllRecords);
router.get('/:id', getRecordById);
router.put('/:id', updateRecord);
router.delete('/:id', deleteRecord);

module.exports = router;
