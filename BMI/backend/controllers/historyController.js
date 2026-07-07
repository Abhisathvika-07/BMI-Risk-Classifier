const firebaseService = require('../services/firebaseService');

exports.getAllRecords = async (req, res, next) => {
  try {
    const records = await firebaseService.getAllRecords();
    res.json({ records });
  } catch (error) {
    next(error);
  }
};

exports.getRecordById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const record = await firebaseService.getRecordById(id);
    if (!record) {
      return res.status(404).json({ error: 'Patient record not found.' });
    }
    res.json({ record });
  } catch (error) {
    next(error);
  }
};

exports.updateRecord = async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = req.body;
    const record = await firebaseService.getRecordById(id);
    if (!record) {
      return res.status(404).json({ error: 'Patient record not found.' });
    }
    const updatedRecord = await firebaseService.updateRecord(id, { ...data, updatedAt: new Date().toISOString() });
    res.json({ record: updatedRecord });
  } catch (error) {
    next(error);
  }
};

exports.deleteRecord = async (req, res, next) => {
  try {
    const { id } = req.params;
    await firebaseService.deleteRecord(id);
    res.json({ message: 'Record deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
