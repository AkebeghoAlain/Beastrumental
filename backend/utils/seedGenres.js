const mongoose = require('mongoose');
const Genre = require('../models/Genre');
require('dotenv').config();

const defaultGenres = [
  'Hip Hop',
  'Trap',
  'R&B',
  'Pop',
  'Electronic',
  'Rock',
  'Jazz',
  'Reggae',
  'Country',
  'Afrobeat',
  'Drill',
  'Lo-Fi',
  'House',
  'Techno',
  'Dancehall'
];

const seedGenres = async () => {
  try {
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/beastrumental';
    
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('MongoDB connected');

    // Check if genres already exist
    const existingGenres = await Genre.find();
    
    if (existingGenres.length > 0) {
      console.log('Genres already seeded');
      process.exit(0);
    }

    // Create default genres
    const genrePromises = defaultGenres.map(name => 
      Genre.create({
        name,
        isDefault: true
      })
    );

    await Promise.all(genrePromises);
    
    console.log(`Successfully seeded ${defaultGenres.length} genres`);
    process.exit(0);
  } catch (error) {
    console.error('Error seeding genres:', error);
    process.exit(1);
  }
};

seedGenres();
