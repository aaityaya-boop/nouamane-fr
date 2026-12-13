import Studio from '@/components/new-year/Studio';
import { readEdit } from '@/components/new-year/catalog';
export default async function Page(){return <Studio items={await readEdit()}/>;}
