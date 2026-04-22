import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, pool, barbershopsTable, branchesTable, servicesTable } from "./index";

type SeedService = {
  name: string;
  description?: string;
  durationMinutes: number;
  price: string;
};

type SeedBranch = {
  name: string;
  address: string;
  city: string;
  phone?: string;
  openTime?: string;
  closeTime?: string;
  slotDurationMinutes?: number;
  services: SeedService[];
};

type SeedBarbershop = {
  name: string;
  slug: string;
  description: string;
  phone?: string;
  email?: string;
  paymentEnabled: boolean;
  mpLink?: string;
  whatsappAlias?: string;
  whatsappPhone?: string;
  requirePaymentToBook?: boolean;
  pin: string;
  branches: SeedBranch[];
};

const SEEDS: SeedBarbershop[] = [
  {
    name: "El Barbero Urbano",
    slug: "el-barbero-urbano",
    description: "Barbería moderna con múltiples sucursales en la ciudad.",
    phone: "+54 11 5555-1234",
    email: "hola@elbarberourbano.com",
    paymentEnabled: true,
    mpLink: "https://mpago.la/demo-el-barbero",
    whatsappAlias: "elbarbero.mp",
    whatsappPhone: "+5491155551234",
    requirePaymentToBook: false,
    pin: "1234",
    branches: [
      {
        name: "Centro",
        address: "Av. Corrientes 1234",
        city: "Buenos Aires",
        phone: "+54 11 5555-1234",
        openTime: "09:00",
        closeTime: "20:00",
        slotDurationMinutes: 30,
        services: [
          { name: "Corte clásico", durationMinutes: 30, price: "6000.00" },
          { name: "Corte + barba", durationMinutes: 45, price: "9000.00" },
          { name: "Arreglo de barba", durationMinutes: 20, price: "4500.00" },
        ],
      },
      {
        name: "Palermo",
        address: "Av. Santa Fe 4567",
        city: "Buenos Aires",
        phone: "+54 11 5555-5678",
        openTime: "10:00",
        closeTime: "21:00",
        slotDurationMinutes: 30,
        services: [
          { name: "Corte clásico", durationMinutes: 30, price: "6500.00" },
          { name: "Corte + barba", durationMinutes: 45, price: "9500.00" },
          { name: "Coloración", durationMinutes: 60, price: "15000.00" },
        ],
      },
    ],
  },
  {
    name: "Don Raúl Peluquería",
    slug: "don-raul",
    description: "Peluquería tradicional de barrio, de toda la vida.",
    phone: "+54 11 4444-9876",
    email: "donraul@peluqueria.com",
    paymentEnabled: false,
    pin: "5678",
    branches: [
      {
        name: "Única sucursal",
        address: "Calle Falsa 123",
        city: "Buenos Aires",
        phone: "+54 11 4444-9876",
        openTime: "09:00",
        closeTime: "18:00",
        slotDurationMinutes: 30,
        services: [
          { name: "Corte de caballero", durationMinutes: 30, price: "5000.00" },
          { name: "Corte de niño", durationMinutes: 20, price: "4000.00" },
          { name: "Afeitado clásico", durationMinutes: 25, price: "4500.00" },
        ],
      },
    ],
  },
];

async function seed() {
  console.log("Seeding database...");

  for (const shop of SEEDS) {
    const pinHash = await bcrypt.hash(shop.pin, 10);

    const existing = await db
      .select()
      .from(barbershopsTable)
      .where(eq(barbershopsTable.slug, shop.slug))
      .limit(1);

    let barbershopId: number;

    if (existing.length > 0) {
      barbershopId = existing[0]!.id;
      await db
        .update(barbershopsTable)
        .set({
          name: shop.name,
          description: shop.description,
          phone: shop.phone ?? null,
          email: shop.email ?? null,
          paymentEnabled: shop.paymentEnabled,
          mpLink: shop.mpLink ?? null,
          whatsappAlias: shop.whatsappAlias ?? null,
          whatsappPhone: shop.whatsappPhone ?? null,
          requirePaymentToBook: shop.requirePaymentToBook ?? false,
          ownerPin: pinHash,
        })
        .where(eq(barbershopsTable.id, barbershopId));
      console.log(`  Updated barbershop: ${shop.name} (#${barbershopId})`);
    } else {
      const [row] = await db
        .insert(barbershopsTable)
        .values({
          name: shop.name,
          slug: shop.slug,
          description: shop.description,
          phone: shop.phone ?? null,
          email: shop.email ?? null,
          paymentEnabled: shop.paymentEnabled,
          paymentProvider: shop.paymentEnabled ? "mercadopago" : null,
          mpLink: shop.mpLink ?? null,
          whatsappAlias: shop.whatsappAlias ?? null,
          whatsappPhone: shop.whatsappPhone ?? null,
          requirePaymentToBook: shop.requirePaymentToBook ?? false,
          ownerPin: pinHash,
        })
        .returning({ id: barbershopsTable.id });
      barbershopId = row!.id;
      console.log(`  Created barbershop: ${shop.name} (#${barbershopId})`);
    }

    for (const branch of shop.branches) {
      const existingBranch = await db
        .select()
        .from(branchesTable)
        .where(eq(branchesTable.barbershopId, barbershopId))
        .then((rows) => rows.find((b) => b.name === branch.name));

      let branchId: number;
      if (existingBranch) {
        branchId = existingBranch.id;
        await db
          .update(branchesTable)
          .set({
            address: branch.address,
            city: branch.city,
            phone: branch.phone ?? null,
            openTime: branch.openTime ?? "09:00",
            closeTime: branch.closeTime ?? "19:00",
            slotDurationMinutes: branch.slotDurationMinutes ?? 30,
            isActive: true,
          })
          .where(eq(branchesTable.id, branchId));
        console.log(`    Updated branch: ${branch.name} (#${branchId})`);
      } else {
        const [row] = await db
          .insert(branchesTable)
          .values({
            barbershopId,
            name: branch.name,
            address: branch.address,
            city: branch.city,
            phone: branch.phone ?? null,
            openTime: branch.openTime ?? "09:00",
            closeTime: branch.closeTime ?? "19:00",
            slotDurationMinutes: branch.slotDurationMinutes ?? 30,
          })
          .returning({ id: branchesTable.id });
        branchId = row!.id;
        console.log(`    Created branch: ${branch.name} (#${branchId})`);
      }

      for (const service of branch.services) {
        const existingServices = await db
          .select()
          .from(servicesTable)
          .where(eq(servicesTable.branchId, branchId));
        const match = existingServices.find((s) => s.name === service.name);

        if (match) {
          await db
            .update(servicesTable)
            .set({
              description: service.description ?? null,
              durationMinutes: service.durationMinutes,
              price: service.price,
              isActive: true,
            })
            .where(eq(servicesTable.id, match.id));
        } else {
          await db.insert(servicesTable).values({
            branchId,
            name: service.name,
            description: service.description ?? null,
            durationMinutes: service.durationMinutes,
            price: service.price,
          });
        }
      }
      console.log(`      Synced ${branch.services.length} services`);
    }
  }

  console.log("Seed complete.");
}

seed()
  .then(() => pool.end())
  .catch((err) => {
    console.error("Seed failed:", err);
    pool.end();
    process.exit(1);
  });
