# Database Selection

## Overview
We chose PostgreSQL for SpendWise because it is a relational database management system, and our application's data is highly structured.

## Data Entities and Relationships
Our main entities are transactions and categories. Each transaction contains information such as its title, amount, date, and type, and it is associated with a category through a foreign key.

## Technical Rationale
PostgreSQL was a suitable choice because we needed structured relationships, referential integrity, and reliable transaction handling for financial records.

## Alternatives Considered
We considered MongoDB as an alternative, but our data has a well-defined structure and clear relationships. PostgreSQL's relational model, constraints, and support for joins made it a better fit.

## Common Database Operations
Our most frequent operations include adding transactions, retrieving recent transactions, filtering by transaction type or date, and generating monthly financial reports.

## Scale and Infrastructure
Since SpendWise is designed as a single-user, offline-first application, we expect a relatively small data volume. PostgreSQL provides more than enough capability without requiring distributed infrastructure.
