
# Murabbi Database Setup

## Requirements
- Node.js
- MongoDB
- MongoDB running locally

## Installation

npm install

## Environment Configuration

Create a .env file:

MONGO_URI=mongodb://127.0.0.1:27017/murabbi

## Database Setup

Run:

npm run db:setup

This command automatically:
- Connects to MongoDB
- Creates missing collections
- Preserves existing collections
- Creates indexes defined in Mongoose models

## Start Backend

npm run dev
