import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import QRCode from "qrcode";
import "./fonts";

export type QrCardData = { name: string; profession: string | null; phone: string | null; url: string; color: string };

// A4 vərəqdə 10 vizit kartı (85×54 mm), kəsmək üçün nazik çərçivə ilə
const s = StyleSheet.create({
  page: { paddingVertical: 38, paddingHorizontal: 56, fontFamily: "DejaVu Sans", flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start" },
  card: { width: 241, height: 153, border: "0.5px dashed #d1d5db", padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  info: { width: 125 },
  name: { fontSize: 12, fontWeight: 700 },
  line: { fontSize: 8, color: "#4b5563", marginTop: 3 },
  qr: { width: 82, height: 82 },
});

export async function renderQrCardPdf(data: QrCardData) {
  const qr = await QRCode.toDataURL(data.url, { margin: 0, width: 320 });
  return renderToBuffer(
    <Document title={data.name}>
      <Page size="A4" style={s.page}>
        {Array.from({ length: 10 }, (_, i) => (
          <View key={i} style={s.card} wrap={false}>
            <View style={s.info}>
              <Text style={[s.name, { color: data.color }]}>{data.name}</Text>
              {data.profession && <Text style={s.line}>{data.profession}</Text>}
              {data.phone && <Text style={s.line}>{data.phone}</Text>}
              <Text style={s.line}>{data.url.replace(/^https?:\/\//, "")}</Text>
            </View>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={qr} style={s.qr} />
          </View>
        ))}
      </Page>
    </Document>,
  );
}
