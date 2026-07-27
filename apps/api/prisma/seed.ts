import { PrismaClient, TemplateKind, Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const templates: Array<{
  slug: string;
  type: TemplateKind;
  name: string;
  category: string;
  description: string;
  definition: Prisma.InputJsonValue;
}> = [
  {
    slug: 'nginx',
    type: 'container',
    name: 'Nginx',
    category: 'web',
    description: 'Reverse proxy / static web server',
    definition: {
      image: 'nginx:stable',
      ports: [{ container: '80', host: '8080' }],
    },
  },
  {
    slug: 'caddy',
    type: 'container',
    name: 'Caddy',
    category: 'web',
    description: 'Automatic HTTPS web server',
    definition: { image: 'caddy:2', ports: [{ container: '80' }, { container: '443' }] },
  },
  {
    slug: 'postgres',
    type: 'container',
    name: 'PostgreSQL',
    category: 'database',
    description: 'Relational database',
    definition: {
      image: 'postgres:16',
      env: [{ name: 'POSTGRES_PASSWORD', required: true }],
      ports: [{ container: '5432' }],
    },
  },
  {
    slug: 'mysql',
    type: 'container',
    name: 'MySQL',
    category: 'database',
    description: 'MySQL database',
    definition: { image: 'mysql:8', ports: [{ container: '3306' }] },
  },
  {
    slug: 'mariadb',
    type: 'container',
    name: 'MariaDB',
    category: 'database',
    description: 'MariaDB database',
    definition: { image: 'mariadb:11', ports: [{ container: '3306' }] },
  },
  {
    slug: 'mongo',
    type: 'container',
    name: 'MongoDB',
    category: 'database',
    description: 'Document database',
    definition: { image: 'mongo:7', ports: [{ container: '27017' }] },
  },
  {
    slug: 'redis',
    type: 'container',
    name: 'Redis',
    category: 'cache',
    description: 'In-memory cache / broker',
    definition: { image: 'redis:7', ports: [{ container: '6379' }] },
  },
  {
    slug: 'rabbitmq',
    type: 'container',
    name: 'RabbitMQ',
    category: 'messaging',
    description: 'Message broker',
    definition: { image: 'rabbitmq:3-management', ports: [{ container: '5672' }, { container: '15672' }] },
  },
  {
    slug: 'minio',
    type: 'container',
    name: 'MinIO',
    category: 'storage',
    description: 'S3-compatible object storage',
    definition: { image: 'minio/minio', ports: [{ container: '9000' }, { container: '9001' }] },
  },
  {
    slug: 'registry',
    type: 'container',
    name: 'Docker Registry',
    category: 'devops',
    description: 'Private container registry',
    definition: { image: 'registry:2', ports: [{ container: '5000' }] },
  },
  {
    slug: 'ubuntu',
    type: 'container',
    name: 'Ubuntu',
    category: 'os',
    description: 'Ubuntu shell sandbox',
    definition: { image: 'ubuntu:24.04' },
  },
  {
    slug: 'nodejs',
    type: 'container',
    name: 'Node.js',
    category: 'runtime',
    description: 'Node.js runtime',
    definition: { image: 'node:22', ports: [{ container: '3000' }] },
  },
  {
    slug: 'ghost',
    type: 'container',
    name: 'Ghost',
    category: 'cms',
    description: 'Ghost blogging platform',
    definition: { image: 'ghost:5', ports: [{ container: '2368' }] },
  },
  {
    slug: 'filebrowser',
    type: 'container',
    name: 'Filebrowser',
    category: 'tools',
    description: 'Web file manager',
    definition: { image: 'filebrowser/filebrowser', ports: [{ container: '80' }] },
  },
  {
    slug: 'wordpress',
    type: 'stack',
    name: 'WordPress',
    category: 'cms',
    description: 'WordPress + MySQL stack',
    definition: {
      compose: `services:
  wordpress:
    image: wordpress:latest
    ports: ["8080:80"]
    environment:
      WORDPRESS_DB_HOST: db
      WORDPRESS_DB_USER: wp
      WORDPRESS_DB_PASSWORD: wp
      WORDPRESS_DB_NAME: wp
  db:
    image: mysql:8
    environment:
      MYSQL_DATABASE: wp
      MYSQL_USER: wp
      MYSQL_PASSWORD: wp
      MYSQL_ROOT_PASSWORD: root
`,
    },
  },
];

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@zoneforge.local';
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMeNow!';

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    create: { email, passwordHash, name: 'Admin', role: 'admin' },
    update: { passwordHash },
  });

  for (const t of templates) {
    await prisma.template.upsert({
      where: { slug: t.slug },
      create: t,
      update: {
        name: t.name,
        category: t.category,
        description: t.description,
        definition: t.definition,
        type: t.type,
      },
    });
  }

  await prisma.environment.upsert({
    where: { id: 'seed-local-env' },
    create: {
      id: 'seed-local-env',
      name: 'local',
      description: 'Environnement Docker local (seed)',
    },
    update: {},
  });

  // eslint-disable-next-line no-console
  console.log(`Seeded admin ${email} and ${templates.length} templates`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
