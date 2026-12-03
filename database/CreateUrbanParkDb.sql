IF NOT EXISTS (SELECT 1 FROM sys.databases WHERE name = N'UrbanParkDb')
BEGIN
    CREATE DATABASE UrbanParkDb;
END
GO

USE UrbanParkDb;
GO

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        Id            INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        FullName      NVARCHAR(120) NOT NULL,
        Email         NVARCHAR(256) NOT NULL,
        PasswordHash  NVARCHAR(500) NOT NULL,
        Role          NVARCHAR(32) NOT NULL,
        CreatedAt     DATETIME2 NOT NULL
    );
    CREATE UNIQUE INDEX UX_Users_Email ON dbo.Users (Email);
END
GO

IF OBJECT_ID(N'dbo.Tariffs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Tariffs (
        VehicleType   NVARCHAR(32) NOT NULL PRIMARY KEY,
        RatePerHour   DECIMAL(18,2) NOT NULL
    );
END
GO

IF OBJECT_ID(N'dbo.Vehicles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Vehicles (
        Id            INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        Plate         NVARCHAR(8) NOT NULL,
        VehicleType   NVARCHAR(32) NOT NULL,
        EntryTime     DATETIME2 NOT NULL,
        ExitTime      DATETIME2 NULL,
        RatePerHour   DECIMAL(18,2) NOT NULL,
        HoursCharged  INT NOT NULL DEFAULT 0,
        TotalPaid     DECIMAL(18,2) NOT NULL DEFAULT 0,
        Status        NVARCHAR(32) NOT NULL
    );
    CREATE INDEX IX_Vehicles_Plate_Status ON dbo.Vehicles (Plate, Status);
END
GO
