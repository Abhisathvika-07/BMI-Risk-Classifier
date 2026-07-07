const fs = require('fs');
const { firestore, mode, collectionName, localDataPath } = require('../config/firebase');

const readLocalDb = () => {
  const content = fs.readFileSync(localDataPath, 'utf8');
  return JSON.parse(content || '{}');
};

const writeLocalDb = (data) => {
  fs.writeFileSync(localDataPath, JSON.stringify(data, null, 2));
};

const localCollection = () => {
  const db = readLocalDb();
  if (!db[collectionName]) db[collectionName] = [];
  return db;
};

const createLocalId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const firebaseCollection = () => firestore.collection(collectionName);

exports.saveRecord = async (record) => {
  if (mode === 'firebase') {
    const docRef = await firebaseCollection().add(record);
    return { id: docRef.id, ...record };
  }

  const db = localCollection();
  const id = createLocalId();
  const storedRecord = { id, ...record };
  db[collectionName].unshift(storedRecord);
  writeLocalDb(db);
  return storedRecord;
};

exports.getAllRecords = async () => {
  if (mode === 'firebase') {
    const snapshot = await firebaseCollection().orderBy('createdAt', 'desc').get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  const db = localCollection();
  return db[collectionName];
};

exports.getRecordById = async (id) => {
  if (mode === 'firebase') {
    const doc = await firebaseCollection().doc(id).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  }

  const db = localCollection();
  return db[collectionName].find((entry) => entry.id === id) || null;
};

exports.updateRecord = async (id, data) => {
  if (mode === 'firebase') {
    const docRef = firebaseCollection().doc(id);
    await docRef.update(data);
    const doc = await docRef.get();
    return { id: doc.id, ...doc.data() };
  }

  const db = localCollection();
  const index = db[collectionName].findIndex((entry) => entry.id === id);
  if (index === -1) return null;
  db[collectionName][index] = { ...db[collectionName][index], ...data, id };
  writeLocalDb(db);
  return db[collectionName][index];
};

exports.deleteRecord = async (id) => {
  if (mode === 'firebase') {
    await firebaseCollection().doc(id).delete();
    return;
  }

  const db = localCollection();
  db[collectionName] = db[collectionName].filter((entry) => entry.id !== id);
  writeLocalDb(db);
};
