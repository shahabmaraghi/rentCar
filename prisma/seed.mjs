import { createRequire } from "node:module";
import { copyFile, mkdir, readFile } from "fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const require = createRequire(import.meta.url);
const { v2: cloudinary } = require("cloudinary");
const imageDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "seed-images");

const prisma = new PrismaClient();

const adminId = "22222222-2222-4222-8222-222222222222";
const ownerId = adminId;

const vehicles = [
  {
    id: "33333333-3333-4333-8333-333333333333",
    modelName: "Toyota Vios",
    type: 0,
    color: "White",
    plateNumber: "RNT-1001",
    description: "Compact sedan available for daily rental.",
    ownerId,
    imageFile: "toyota-vios.jpg",
  },
  {
    id: "33333333-3333-4333-8333-333333333334",
    modelName: "Honda City",
    type: 0,
    color: "Silver",
    plateNumber: "RNT-1002",
    description: "Fuel-efficient sedan with Bluetooth and a rear camera.",
    ownerId,
    imageFile: "honda-city.jpg",
  },
  {
    id: "33333333-3333-4333-8333-333333333335",
    modelName: "Mitsubishi Xpander",
    type: 0,
    color: "Black",
    plateNumber: "RNT-1003",
    description: "Seven-seat MPV for family and airport trips.",
    ownerId,
    imageFile: "mitsubishi-xpander.jpg",
  },
  {
    id: "33333333-3333-4333-8333-333333333336",
    modelName: "Yamaha NMAX",
    type: 1,
    color: "Blue",
    plateNumber: "RNT-2001",
    description: "Automatic scooter for city errands.",
    ownerId,
    imageFile: "yamaha-nmax.jpg",
  },
  {
    id: "33333333-3333-4333-8333-333333333337",
    modelName: "Honda Click",
    type: 1,
    color: "Red",
    plateNumber: "RNT-2002",
    description: "Light motorcycle with a top case and phone mount.",
    ownerId,
    imageFile: "honda-click.jpg",
  },
  {
    id: "55555555-5555-4555-8555-555555555551",
    modelName: "Toyota Fortuner",
    type: 0,
    color: "Gray",
    plateNumber: "ADM-3001",
    description: "SUV with room for luggage and long drives.",
    ownerId: adminId,
    imageFile: "toyota-fortuner.jpg",
  },
  {
    id: "55555555-5555-4555-8555-555555555552",
    modelName: "Hyundai Staria",
    type: 0,
    color: "White",
    plateNumber: "ADM-3002",
    description: "Van for group pickups and events.",
    ownerId: adminId,
    imageFile: "hyundai-staria.jpg",
  },
  {
    id: "55555555-5555-4555-8555-555555555553",
    modelName: "Suzuki Burgman",
    type: 1,
    color: "Black",
    plateNumber: "ADM-4001",
    description: "Maxi scooter with under-seat storage.",
    ownerId: adminId,
    imageFile: "suzuki-burgman.jpg",
  },
  {
    id: "66666666-6666-4666-8666-666666666661",
    modelName: "Honda Civic",
    type: 0,
    color: "White",
    plateNumber: "RNT-1004",
    description: "Quiet sedan with a large trunk for city and highway trips.",
    ownerId,
    imageFile: "honda-civic.jpg",
  },
  {
    id: "66666666-6666-4666-8666-666666666662",
    modelName: "Mazda CX-5",
    type: 0,
    color: "Blue",
    plateNumber: "RNT-1005",
    description: "Compact crossover with a high driving position.",
    ownerId,
    imageFile: "mazda-cx5.jpg",
  },
  {
    id: "66666666-6666-4666-8666-666666666663",
    modelName: "Toyota Hiace",
    type: 0,
    color: "Silver",
    plateNumber: "ADM-3003",
    description: "Passenger van for groups, tours, and airport transfers.",
    ownerId: adminId,
    imageFile: "toyota-hiace.jpg",
  },
  {
    id: "66666666-6666-4666-8666-666666666664",
    modelName: "Honda PCX",
    type: 1,
    color: "White",
    plateNumber: "RNT-2003",
    description: "Comfortable scooter with storage under the seat.",
    ownerId,
    imageFile: "honda-pcx.jpg",
  },
];

function hoursFromNow(hours) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

const bookings = [
  {
    id: "44444444-4444-4444-8444-444444444441",
    vehicleId: vehicles[0].id,
    bookerName: "Maya Cruz",
    bookerEmail: "maya.cruz@example.com",
    bookerPhone: "09171230001",
    status: 0,
    startOffset: 24,
    endOffset: 48,
    userId: ownerId,
  },
  {
    id: "77777777-7777-4777-8777-777777777771",
    vehicleId: vehicles[1].id,
    bookerName: "Maya Cruz",
    bookerEmail: "maya.cruz@example.com",
    bookerPhone: "09171230001",
    status: 3,
    startOffset: -240,
    endOffset: -192,
    userId: ownerId,
  },
  {
    id: "44444444-4444-4444-8444-444444444442",
    vehicleId: vehicles[1].id,
    bookerName: "Leo Santos",
    bookerEmail: "leo.santos@example.com",
    bookerPhone: "09171230002",
    status: 1,
    startOffset: 6,
    endOffset: 30,
    userId: ownerId,
  },
  {
    id: "44444444-4444-4444-8444-444444444443",
    vehicleId: vehicles[2].id,
    bookerName: "Aria Mendoza",
    bookerEmail: "aria.mendoza@example.com",
    bookerPhone: "09171230003",
    status: 1,
    startOffset: 72,
    endOffset: 120,
    userId: ownerId,
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    vehicleId: vehicles[3].id,
    bookerName: "Noah Reyes",
    bookerEmail: "noah.reyes@example.com",
    bookerPhone: "09171230004",
    status: 2,
    startOffset: -48,
    endOffset: -24,
    userId: ownerId,
  },
  {
    id: "44444444-4444-4444-8444-444444444445",
    vehicleId: vehicles[4].id,
    bookerName: "Sofia Lim",
    bookerEmail: "sofia.lim@example.com",
    bookerPhone: "09171230005",
    status: 3,
    startOffset: -96,
    endOffset: -72,
    userId: ownerId,
  },
  {
    id: "44444444-4444-4444-8444-444444444446",
    vehicleId: vehicles[0].id,
    bookerName: "Julian Park",
    bookerEmail: "julian.park@example.com",
    bookerPhone: "09171230006",
    status: 3,
    startOffset: -168,
    endOffset: -144,
    userId: ownerId,
  },
  {
    id: "44444444-4444-4444-8444-444444444451",
    vehicleId: "55555555-5555-4555-8555-555555555551",
    bookerName: "Elena Garcia",
    bookerEmail: "elena.garcia@example.com",
    bookerPhone: "09181230001",
    status: 0,
    startOffset: 12,
    endOffset: 36,
    userId: adminId,
  },
  {
    id: "44444444-4444-4444-8444-444444444452",
    vehicleId: "55555555-5555-4555-8555-555555555552",
    bookerName: "Marco Diaz",
    bookerEmail: "marco.diaz@example.com",
    bookerPhone: "09181230002",
    status: 1,
    startOffset: 48,
    endOffset: 96,
    userId: adminId,
  },
  {
    id: "44444444-4444-4444-8444-444444444453",
    vehicleId: "55555555-5555-4555-8555-555555555553",
    bookerName: "Hana Ito",
    bookerEmail: "hana.ito@example.com",
    bookerPhone: "09181230003",
    status: 3,
    startOffset: -72,
    endOffset: -48,
    userId: adminId,
  },
];

async function upsertRole(name) {
  return prisma.role.upsert({
    where: { name },
    update: {},
    create: {
      id: crypto.randomUUID(),
      name,
      normalizedName: name.toUpperCase(),
    },
  });
}

async function upsertUser({ id, email, password, firstName, lastName, businessName, coordinates, phoneNumber = "", roleIds }) {
  const passwordHash = bcrypt.hashSync(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      firstName,
      lastName,
      businessName,
      businessCoordinatesString: coordinates,
      phoneNumber,
      passwordHash,
    },
    create: {
      id,
      email,
      normalizedEmail: email.toUpperCase(),
      userName: email,
      normalizedUserName: email.toUpperCase(),
      firstName,
      lastName,
      businessName,
      businessCoordinatesString: coordinates,
      phoneNumber,
      passwordHash,
      securityStamp: crypto.randomUUID(),
      concurrencyStamp: crypto.randomUUID(),
      emailConfirmed: true,
    },
  });

  for (const roleId of roleIds) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId } },
      update: {},
      create: { userId: user.id, roleId },
    });
  }

  return user;
}

async function main() {
  const userRole = await upsertRole("User");
  const adminRole = await upsertRole("Admin");
  const superAdminRole = await upsertRole("SuperAdmin");

  await upsertUser({
    id: adminId,
    email: "admin@renta.local",
    password: "Admin123!",
    firstName: "Renta",
    lastName: "Admin",
    businessName: "Renta",
    coordinates: JSON.stringify({ lat: 14.5995, lng: 120.9842 }),
    roleIds: [userRole.id, adminRole.id],
  });

  await upsertUser({
    id: "88888888-8888-4888-8888-888888888888",
    email: "superadmin@renta.local",
    password: "SuperAdmin123!",
    firstName: "Renta",
    lastName: "Superadmin",
    businessName: "Renta",
    coordinates: "",
    roleIds: [superAdminRole.id],
  });

  const landingDefaults = JSON.parse(
    await readFile(
      path.join(process.cwd(), "src", "lib", "cms-defaults.json"),
      "utf8"
    )
  );

  await prisma.cmsLandingPage.upsert({
    where: { id: "home" },
    update: {},
    create: { id: "home", content: JSON.stringify(landingDefaults) },
  });

  const renter = await upsertUser({
    id: "77777777-7777-4777-8777-777777777777",
    email: "maya.cruz@example.com",
    password: "Renter123!",
    firstName: "Maya",
    lastName: "Cruz",
    businessName: "",
    coordinates: "",
    phoneNumber: "09171230001",
    roleIds: [userRole.id],
  });

  await prisma.vehicle.updateMany({
    where: { ownerId: "11111111-1111-4111-8111-111111111111" },
    data: { ownerId: adminId },
  });
  await prisma.booking.updateMany({
    where: { userId: "11111111-1111-4111-8111-111111111111" },
    data: { userId: adminId },
  });
  const retiredOwner = await prisma.user.findUnique({
    where: { email: "owner@renta.local" },
  });
  if (retiredOwner) {
    await prisma.userRole.deleteMany({ where: { userId: retiredOwner.id } });
    await prisma.user.delete({ where: { id: retiredOwner.id } });
  }

  await prisma.mediumType.upsert({
    where: { id: 1 },
    update: { name: "Cash" },
    create: { id: 1, name: "Cash" },
  });
  await prisma.mediumType.upsert({
    where: { id: 2 },
    update: { name: "Bank Transfer" },
    create: { id: 2, name: "Bank Transfer" },
  });

  await prisma.subscriptionTier.upsert({
    where: { id: 1 },
    update: { price: 9.99 },
    create: {
      id: 1,
      tierName: "Basic",
      tierDescription: "List a small fleet",
      price: 9.99,
    },
  });
  await prisma.subscriptionTier.upsert({
    where: { id: 2 },
    update: { price: 29.99 },
    create: {
      id: 2,
      tierName: "Pro",
      tierDescription: "List a larger fleet",
      price: 29.99,
    },
  });

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  for (const vehicle of vehicles) {
    const { imageFile, ...record } = vehicle;

    await prisma.vehicle.upsert({
      where: { id: vehicle.id },
      update: {
        modelName: record.modelName,
        type: record.type,
        color: record.color,
        plateNumber: record.plateNumber,
        description: record.description,
        ownerId: record.ownerId,
      },
      create: record,
    });

    if (!imageFile) continue;

    const hasCloudinary = Boolean(
      process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    );
    let bucket = "local";
    let objectKey = `uploads/vehicles/${imageFile}`;

    if (hasCloudinary) {
      const uploaded = await cloudinary.uploader.upload(
        path.join(imageDir, imageFile),
        {
          folder: `renta/vehicles/${vehicle.id}`,
          public_id: "photo",
          overwrite: true,
          resource_type: "image",
        }
      );
      bucket = "cloudinary";
      objectKey = uploaded.public_id;
    } else {
      const publicDir = path.join(process.cwd(), "public", "uploads", "vehicles");
      await mkdir(publicDir, { recursive: true });
      await copyFile(path.join(imageDir, imageFile), path.join(publicDir, imageFile));
    }

    await prisma.vehicleImage.deleteMany({ where: { vehicleId: vehicle.id } });
    await prisma.vehicleImage.create({
      data: {
        id: crypto.randomUUID(),
        s3BucketName: bucket,
        s3ObjectKey: objectKey,
        vehicleId: vehicle.id,
      },
    });

    console.log(`image ${vehicle.modelName} -> ${bucket === "local" ? `/${objectKey}` : objectKey}`);
  }

  for (const booking of bookings) {
    const renterAccount = await prisma.user.findUnique({
      where: { email: booking.bookerEmail },
    });
    const data = {
      startTime: hoursFromNow(booking.startOffset),
      endTime: hoursFromNow(booking.endOffset),
      bookerName: booking.bookerName,
      bookerEmail: booking.bookerEmail,
      bookerPhone: booking.bookerPhone,
      userId: booking.userId,
      renterId: renterAccount?.id ?? null,
      vehicleId: booking.vehicleId,
      status: booking.status,
    };

    await prisma.booking.upsert({
      where: { id: booking.id },
      update: data,
      create: { id: booking.id, ...data },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
