export const DRIVE_FOLDER_ID = '14Lek_9-Lk7W42GTDOO1VkIvwS5VqKOK6';
export const DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DRIVE_FOLDER_ID}?usp=drive_link`;

export function driveThumbUrl(fileId, width = 1200) {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${width}`;
}

export function inferCollection(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('budapest')) return 'Budapest';
  if (lower.includes('himatekkom')) return 'HIMATEKKOM';
  if (lower.includes('impact')) return 'Impact';
  if (lower.includes('slide_') || lower.includes('story')) return 'Editorial Slides';
  return 'Visual Studio';
}

export function cleanDriveTitle(name = '') {
  return name
    .replace(/\.(png|jpe?g|webp|gif|mp4)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Seeded items directly from the owner's Google Drive folder (14Lek_9-Lk7W42GTDOO1VkIvwS5VqKOK6)
export const SEEDED_DRIVE_ITEMS = [
  { id: '1j8jGQqOp3nBE3z8hgUp9wee6qcpDoYoO', name: 'budapest11.png' },
  { id: '19RAcSdh0cgZH7YKze5NsOCrPg_x6Z4lN', name: 'budapest12.png' },
  { id: '1lsvPEJTXLKn4ElHXuYge05XkV8Lu_-GA', name: 'budapest13.png' },
  { id: '1pbbKlcV2R1uDjk-vtO15rXeWWSRDRP5x', name: 'budapest14.png' },
  { id: '1eSvTlKIxV-LQeFQ1aubsLbm9Fpbf2C7h', name: 'budapest15.png' },
  { id: '1Cugka-U1A9jMEP0YcxOT7md1iPDBgED5', name: 'HIMATEKKOM x HIMABITS (0-00-13-19).png' },
  { id: '1yXIVdOFnEM1ouBXQhOnOYThAhaiUpCB8', name: 'HIMATEKKOM x HIMABITS (0-00-15-15).png' },
  { id: '1YaAMDfTGZm5JQb54bJfO_TYcq4vzfU85', name: 'Impact (1).png' },
  { id: '1l9odiXOCXt3A6NpCcrr-AALc0FrV6xMV', name: 'Impact (2).png' },
  { id: '1I7LPiqDFy-KJCmsSmMTMJsD0vwZd0hAk', name: 'Impact (4).png' },
  { id: '1kM2e3BNdcdDykWnz-dNMTAy0Qwvn8MXV', name: 'slide_01_cover 2.png' },
  { id: '1qVTOMv7ftP8Z7-x9-Nsvc4kZK-Wp1T4z', name: 'slide_02_get_to_know 2.png' },
  { id: '1SAsbELxIzxCjxa_qJmkAyqGMZBBIpWVU', name: 'slide_03_where_it_all_began 2.png' },
  { id: '1rhxdyBQBfm7B5FMg0OAu-NnsThUegSb8', name: 'slide_04_where_did_it_start 1.png' },
  { id: '1fAwY2QR23iG8Z8cYthoaZk5L4UqTWLt5', name: 'slide_05_what_do_you_do_now 1.png' },
  { id: '1BR39-ag8ACmkF51ieb_F7f-ly9Y6QQ21', name: 'slide_06_ekspektasi_kenyataan 1.png' },
  { id: '1C880MZeNh_p3A2Ck_RKPk8K_7Ce-PS1R', name: 'slide_07_chat_corner 1.png' },
  { id: '1IqIHv9CsIR-QR7H-rInDoO3UuS-tndEh', name: 'slide_08_if_i_could_go_back 1.png' },
  { id: '1yCNfgcT_27acJezL6vXGbbc8aheFiow_', name: 'slide_09_alumni_says 1.png' },
  { id: '1wDjRjhMs2EbgAlSWls_r-iWKSQmO-7vG', name: 'Story 2.png' },
  { id: '1cIYFZHfle9K-NYobP1ZohZqjB4mOJs8L', name: 'IMG_2849.PNG' },
  { id: '1Mbj4tdXpmF24NkGaVzWZlrmdhhYS4X-K', name: 'IMG_2850.PNG' },
  { id: '1qCf_mf_CC1G1aHgqdVV499mADBTIikZ2', name: 'IMG_2851.PNG' },
  { id: '1wIFhGY0CLQctdclWHpdJIz-hWKitK1WD', name: 'IMG_2852.PNG' },
  { id: '1rxEbQx5ecURgjR9U-YWGzWlGKspOe9UO', name: 'IMG_2853.PNG' },
  { id: '1CKUPesVWzkmynMeviSGUXPkxnNp1CZei', name: 'image 19 (2).png' },
].map((file) => {
  const title = cleanDriveTitle(file.name);
  const collection = inferCollection(file.name);
  return {
    id: `drive-${file.id}`,
    driveId: file.id,
    title,
    category: collection,
    type: 'image',
    src: driveThumbUrl(file.id, 1400),
    thumb: driveThumbUrl(file.id, 720),
    summary: `${collection} artwork synced from portfolio Drive.`,
    tools: ['Drive Portfolio', collection],
    driveUrl: `https://drive.google.com/file/d/${file.id}/view`,
  };
});
