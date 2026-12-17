// Browser adapter for the public Pages MCP tools. The user's question never enters this module.
// CPython MT19937 and the bundled deck below correspond to pages.js + deck-v0.1, release 1.2.0.
const enc = new TextEncoder();
const hex = (b) =>
  Array.from(new Uint8Array(b), (n) => n.toString(16).padStart(2, "0")).join(
    "",
  );
const digest = async (s) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const random = () => hex(crypto.getRandomValues(new Uint8Array(16)));
// Match CPython Random's unsigned integer seeding and 53-bit random().
function pythonRandom(seed) {
  const words = [];
  do {
    words.push(Number(seed & 0xffffffffn));
    seed >>= 32n;
  } while (seed);
  const a = new Uint32Array(624);
  a[0] = 19650218;
  for (let i = 1; i < 624; i++)
    a[i] = Math.imul(1812433253, a[i - 1] ^ (a[i - 1] >>> 30)) + i;
  let i = 1;
  for (let k = 0; k < 1247; k++) {
    const j = k % words.length,
      first = k < 624;
    a[i] =
      (a[i] ^
        Math.imul(a[i - 1] ^ (a[i - 1] >>> 30), first ? 1664525 : 1566083941)) +
      (first ? words[j] + j : -i);
    if (++i === 624) {
      a[0] = a[623];
      i = 1;
    }
  }
  a[0] = 0x80000000;
  let index = 624;
  function next() {
    if (index === 624) {
      for (let k = 0; k < 624; k++) {
        const y = (a[k] & 0x80000000) | (a[(k + 1) % 624] & 0x7fffffff);
        a[k] = a[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      index = 0;
    }
    let y = a[index++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    return (y ^ (y >>> 18)) >>> 0;
  }
  return {
    float: () =>
      ((next() >>> 5) * 67108864 + (next() >>> 6)) / 9007199254740992,
    below(n) {
      let k;
      do {
        k = next() >>> Math.clz32(n);
      } while (k >= n);
      return k;
    },
  };
}
const CARDS = [
  "Kẻ Khờ",
  "Pháp Sư",
  "Nữ Tư Tế",
  "Nữ Hoàng",
  "Hoàng Đế",
  "Giáo Hoàng",
  "Tình Nhân",
  "Chiến Xa",
  "Sức Mạnh",
  "Ẩn Sĩ",
  "Bánh Xe Số Phận",
  "Công Lý",
  "Người Treo Ngược",
  "Thần Chết",
  "Tiết Độ",
  "Ác Quỷ",
  "Tòa Tháp",
  "Ngôi Sao",
  "Mặt Trăng",
  "Mặt Trời",
  "Phán Xét",
  "Thế Giới",
  "Át Gậy",
  "2 Gậy",
  "3 Gậy",
  "4 Gậy",
  "5 Gậy",
  "6 Gậy",
  "7 Gậy",
  "8 Gậy",
  "9 Gậy",
  "10 Gậy",
  "Tiểu Đồng Gậy",
  "Kỵ Sĩ Gậy",
  "Hoàng Hậu Gậy",
  "Quốc Vương Gậy",
  "Át Cốc",
  "2 Cốc",
  "3 Cốc",
  "4 Cốc",
  "5 Cốc",
  "6 Cốc",
  "7 Cốc",
  "8 Cốc",
  "9 Cốc",
  "10 Cốc",
  "Tiểu Đồng Cốc",
  "Kỵ Sĩ Cốc",
  "Hoàng Hậu Cốc",
  "Quốc Vương Cốc",
  "Át Kiếm",
  "2 Kiếm",
  "3 Kiếm",
  "4 Kiếm",
  "5 Kiếm",
  "6 Kiếm",
  "7 Kiếm",
  "8 Kiếm",
  "9 Kiếm",
  "10 Kiếm",
  "Tiểu Đồng Kiếm",
  "Kỵ Sĩ Kiếm",
  "Hoàng Hậu Kiếm",
  "Quốc Vương Kiếm",
  "Át Tiền",
  "2 Tiền",
  "3 Tiền",
  "4 Tiền",
  "5 Tiền",
  "6 Tiền",
  "7 Tiền",
  "8 Tiền",
  "9 Tiền",
  "10 Tiền",
  "Tiểu Đồng Tiền",
  "Kỵ Sĩ Tiền",
  "Hoàng Hậu Tiền",
  "Quốc Vương Tiền",
];

const SPREADS = {
  single: ["Một Lá", "Chỉ dẫn hiện tại,1,0"],
  three: ["Ba Lá", "Quá khứ,0,0|Hiện tại,1,0|Tương lai,0,1"],
  diamond: ["Năm Lá", "Cốt lõi,1,0|Gốc rễ,0,0|Trở lực,0,0|Tiềm năng,0,0|Lời khuyên,1,1"],
  moon: ["Trăng Khuyết", "Trăng non,1,0|Thượng huyền,0,0|Trăng tròn,1,0|Hạ huyền,0,0"],
  horseshoe: [
    "Móng Ngựa",
    "Quá khứ xa,0,0|Quá khứ gần,0,0|Hiện tại,1,0|Tương lai gần,0,0|Tác động ngoài,1,0|Lời khuyên,0,1|Kết quả,1,1",
  ],
  celtic: [
    "Celtic Cross",
    "Cốt lõi,1,0|Giao cắt,0,0|Mục tiêu ý thức,0,0|Nền tảng quá khứ,0,0|Quá khứ gần,1,0|Tương lai gần,0,0|Bản thân,0,0|Môi trường,0,0|Hy vọng & Nỗi sợ,0,0|Kết quả,1,1",
  ],
};

const ART = {
  "Kẻ Khờ": [
    "major-00.jpg",
    "Người mặc áo trắng đứng bên mép vực trên biển mây, vai vác gậy gỗ treo tay nải vải đỏ, chú chó trắng dưới chân ngước đầu nhìn lên.",
  ],
  "Pháp Sư": [
    "major-01.jpg",
    "Người mặc áo trắng một tay chỉ lên trời, một tay chỉ xuống chiếc đĩa ngôi sao năm cánh trên bàn đá, trên đầu lơ lửng dải sáng hình số tám nằm ngang.",
  ],
  "Nữ Tư Tế": [
    "major-02.jpg",
    "Giữa hai cột đá đen trắng, người khoác khăn voan mỏng đặt hai tay giữ cuộn giấy trên đầu gối, dưới chân là vầng trăng non trắng sáng.",
  ],
  "Nữ Hoàng": [
    "major-03.jpg",
    "Người ngồi trên ngai đá ôm bó lúa mạch vàng, dải voan trắng dài buông xuống theo bậc thềm, dòng sông bên cạnh uốn lượn về phía núi xa.",
  ],
  "Hoàng Đế": [
    "major-04.jpg",
    "Chiếc áo choàng đỏ phủ từ hai bên ngai đá trải xuống bậc thềm, lưng ghế chạm khắc hai đầu cừu quay về hai hướng ngược nhau.",
  ],
  "Giáo Hoàng": [
    "major-05.jpg",
    "Người mặc áo choàng trắng cầm quyền trượng ngồi giữa hai cột đá, hai người quỳ dưới bậc thềm, ở giữa đặt chéo hai chiếc chìa khóa một đỏ một trắng.",
  ],
  "Tình Nhân": [
    "major-06.jpg",
    "Hai bóng người một đen một trắng đứng đối diện nhau qua khe nứt hẹp giữa vách đá, cành cây nở đầy hoa đỏ từ bên trái vươn qua phía trên họ.",
  ],
  "Chiến Xa": [
    "major-07.jpg",
    "Phía trước cỗ xe, hai con nhân sư một đen một trắng sóng vai đạp tung bọt nước, dải vải xanh trên vai người lái xe bay về phía phải bức tranh.",
  ],
  "Sức Mạnh": [
    "major-08.jpg",
    "Con sư tử trắng nằm rạp trong bụi cỏ, nhắm mắt ngẩng đầu; người mặc áo choàng trắng một tay nâng cằm nó, một tay đặt nhẹ lên sống mũi.",
  ],
  "Ẩn Sĩ": [
    "major-09.jpg",
    "Người chống gậy gỗ đứng bên mép vực, giơ chiếc đèn in ngôi sao sáu cánh hướng về biển mây, ánh sáng ấm áp hắt lên ống tay áo.",
  ],
  "Bánh Xe Số Phận": [
    "major-10.jpg",
    "Một bức tượng nhân sư nằm trên đỉnh bánh xe khổng lồ, phía dưới một con rắn trắng trồi đầu ra từ làn mây, thân uốn thành hình vòng cung.",
  ],
  "Công Lý": [
    "major-11.jpg",
    "Người khoác vải đỏ một tay dựng thẳng thanh kiếm dài, tay kia xách chiếc cân với hai đĩa cân trống treo ngang bằng nhau.",
  ],
  "Người Treo Ngược": [
    "major-12.jpg",
    "Người mặc áo trắng bị buộc một cổ chân vào thanh ngang bằng dây thừng, chân kia co lại, ngay phía sau đầu treo ngược là một quầng sáng vàng.",
  ],
  "Thần Chết": [
    "major-13.jpg",
    "Người cưỡi ngựa trắng giơ cao lá cờ đen in bông hồng trắng, trên tảng đá tiền cảnh đặt một chiếc vương miện, xung quanh vương vãi cánh hoa trắng.",
  ],
  "Tiết Độ": [
    "major-14.jpg",
    "Người có đôi cánh trắng một chân đặt trên đá, một chân nhúng xuống nước, từ miệng bình rót ra một dòng ánh sáng vàng chảy vào chiếc bát trên tay kia.",
  ],
  "Ác Quỷ": [
    "major-15.jpg",
    "Người mặc áo choàng đen mọc hai sừng dang rộng hai tay, dây xích rủ xuống nối cổ hai người đang quỳ, đoạn giữa buông chùng chạm đất.",
  ],
  "Tòa Tháp": [
    "major-16.jpg",
    "Một tia sét đánh trúng tháp đá giữa biển, chóp tháp tròn văng sang phải trong ánh lửa, hai bóng người mặc đồ trắng rơi xuống từ hai bên thân tháp.",
  ],
  "Ngôi Sao": [
    "major-17.jpg",
    "Dưới ánh sao, người ngồi nghiêng hai chiếc bình gốm trên tay: một dòng nước tạo gợn sóng trên mặt hồ, dòng kia chảy dọc theo lớp rêu xanh bên bờ.",
  ],
  "Mặt Trăng": [
    "major-18.jpg",
    "Vầng trăng tròn treo giữa hai vách đá, phía dưới người mặc áo choàng trắng quay lưng về phía người xem, chiếc đèn lồng đỏ bên tay tỏa sáng trong sương.",
  ],
  "Mặt Trời": [
    "major-19.jpg",
    "Con ngựa trắng nhấc chân trước giữa bụi hoa hướng dương, người trên lưng ngựa ngẩng đầu dang rộng hai tay, lá cờ đỏ dài trên tay bay sang trái.",
  ],
  "Phán Xét": [
    "major-20.jpg",
    "Người mặc áo trắng trên không thổi chiếc kèn buộc vải đỏ, trên mặt nước năm người nhô mình ra khỏi khung đá riêng của mình, ngẩng mặt lên trời.",
  ],
  "Thế Giới": [
    "major-21.jpg",
    "Trong vòng dây leo hình bầu dục điểm hoa trắng và quả đỏ, một người lơ lửng dang rộng hai tay, mỗi tay cầm một cây gậy mảnh dựng thẳng.",
  ],
  "Át Gậy": [
    "wands-01.jpg",
    "Một cành gỗ vươn thẳng ra từ tầng mây sáng, chồi đỏ trên ngọn nổi bật trên nền vầng mặt trời tròn màu cam nhạt.",
  ],
  "2 Gậy": [
    "wands-02.jpg",
    "Người mặc áo choàng trắng đứng giữa hai cây gậy gỗ buộc lụa đỏ, lòng bàn tay nâng một quả cầu vẽ đường viền các lục địa.",
  ],
  "3 Gậy": [
    "wands-03.jpg",
    "Người mặc áo choàng trắng đứng bên mép vực, tay nắm cây gậy cao nhất trong ba cây gậy gỗ, ngoài mặt nước xa xăm rải rác vài chiếc thuyền buồm đỏ.",
  ],
  "4 Gậy": [
    "wands-04.jpg",
    "Hai dây hoa trắng và quả đỏ giăng trước sau giữa những cây gậy gỗ, hai người mặc đồ trắng mỗi người giơ cao một cánh tay.",
  ],
  "5 Gậy": [
    "wands-05.jpg",
    "Năm người mặc đồ trắng từ các hướng khác nhau rướn người đưa gậy gỗ ra, thân gậy đan chéo thành mạng lưới ở giữa bức tranh.",
  ],
  "6 Gậy": [
    "wands-06.jpg",
    "Con ngựa trắng nhấc một chân trước, trên đỉnh cây gậy người cưỡi giơ cao buộc một vòng lá xanh và hai dải ruy băng đỏ bay về phía sau.",
  ],
  "7 Gậy": [
    "wands-07.jpg",
    "Người mặc áo choàng trắng đứng trên cao, hai tay cầm chéo cây gậy dài buộc dải đỏ, phía dưới sáu cây gậy gỗ từ trong sương chĩa xiên lên.",
  ],
  "8 Gậy": [
    "wands-08.jpg",
    "Tám cành cây nở hoa đỏ nhỏ bay song song chéo xuống phía dưới bên phải trên thung lũng sông, dải voan đỏ ở đuôi cành bay về bên trái.",
  ],
  "9 Gậy": [
    "wands-09.jpg",
    "Người mặc áo choàng trắng hai tay vịn gậy gỗ, dải băng trên cánh tay nhuốm một vệt đỏ, bên cạnh có tám cây gậy xếp cách đều nhau.",
  ],
  "10 Gậy": [
    "wands-10.jpg",
    "Người mặc áo choàng trắng khom lưng vác hai bó gậy gỗ buộc chặt bằng dây đỏ, phía xa con đường hẹp uốn lượn dẫn về cổng thành trong sương.",
  ],
  "Tiểu Đồng Gậy": [
    "wands-11.jpg",
    "Người mặc áo trắng đeo túi vải ngẩng mặt lên, vài chiếc lá non màu cam trên ngọn cành nhỏ trong tay hướng về ánh nắng nhạt.",
  ],
  "Kỵ Sĩ Gậy": [
    "wands-12.jpg",
    "Con ngựa trắng chồm nhảy sang phải với hai chân trước lơ lửng trên không, áo choàng đỏ của người cưỡi tung rộng về phía bên trái.",
  ],
  "Hoàng Hậu Gậy": [
    "wands-13.jpg",
    "Người mặc áo trắng ngồi ngay ngắn trên ngai đá, bông hướng dương trên tay nở ngang vai, một con mèo đen ngồi dưới chân ngước đầu lên.",
  ],
  "Quốc Vương Gậy": [
    "wands-14.jpg",
    "Con sư tử trắng nằm bên phải ngai đá, ở phía bên kia một con thằn lằn nhỏ ngẩng đầu cạnh cây gậy gỗ mọc lá đỏ.",
  ],
  "Át Cốc": [
    "cups-01.jpg",
    "Chim bồ câu trắng dang đôi cánh phía trên chiếc cốc đá, năm dòng nước trong tràn từ miệng cốc rơi xuống làm mặt nước gợn từng vòng sóng.",
  ],
  "2 Cốc": [
    "cups-02.jpg",
    "Hai người khoác áo choàng sáng màu đứng đối diện qua mặt nước, giữa hai chiếc cốc bạc họ nâng trên tay còn một khe hở hẹp.",
  ],
  "3 Cốc": [
    "cups-03.jpg",
    "Ba người mặc áo choàng trắng nâng cao cốc hướng về vầng sáng hồng nhạt, trong bụi hoa trắng dưới chân rủ xuống những chùm nho tím.",
  ],
  "4 Cốc": [
    "cups-04.jpg",
    "Người ngồi chống cằm dưới gốc cây phía sau ba chiếc cốc, một bàn tay vươn ra từ làn sương bên phải nâng chiếc cốc thứ tư.",
  ],
  "5 Cốc": [
    "cups-05.jpg",
    "Người khoác áo choàng xám đậm cúi đầu nhìn ba chiếc cốc đổ bên bờ nước, sau lưng vẫn còn hai chiếc cốc dựng đứng trên triền cỏ.",
  ],
  "6 Cốc": [
    "cups-06.jpg",
    "Trước khung cửa vòm tròn, người đứng chìa ra một chiếc cốc đầy hoa trắng, người quỳ ngồi phía trước đưa tay đón nhận.",
  ],
  "7 Cốc": [
    "cups-07.jpg",
    "Bảy chiếc cốc lơ lửng giữa tầng mây; ở hàng giữa, một chiếc cốc có rồng trắng chui ra, chiếc bên cạnh sừng sững một tòa lâu đài.",
  ],
  "8 Cốc": [
    "cups-08.jpg",
    "Tám chiếc cốc xếp thành hai hàng dưới làn nước nông, người mặc áo choàng trắng quay lưng lại, vai vác tay nải đỏ chống gậy bước đi.",
  ],
  "9 Cốc": [
    "cups-09.jpg",
    "Người mặc áo choàng trắng ngả lưng ngồi thư thái, hai tay buông ngoài tay vịn, phía sau chín chiếc cốc xếp lần lượt dọc bờ tường cong.",
  ],
  "10 Cốc": [
    "cups-10.jpg",
    "Mười chiếc cốc bạc xếp thành hình vòng cung trên không, bốn người bên bờ hướng ra mặt hồ, trong đó một người giơ cao hai cánh tay.",
  ],
  "Tiểu Đồng Cốc": [
    "cups-11.jpg",
    "Một chú cá nhỏ cùng những giọt nước nhảy vọt khỏi miệng cốc, người cầm cốc cúi người về phía trước, tay kia đưa lên gần miệng.",
  ],
  "Kỵ Sĩ Cốc": [
    "cups-12.jpg",
    "Con ngựa trắng nhấc chân trước lội qua nước nông, người trên lưng ngựa xòe bàn tay nâng ngay ngắn một chiếc cốc trong lòng bàn tay.",
  ],
  "Hoàng Hậu Cốc": [
    "cups-13.jpg",
    "Người đội vương miện cúi đầu nâng niu chiếc cốc có nắp đậy, thân cốc và cạnh ghế đá đều chạm khắc hoa văn vỏ sò.",
  ],
  "Quốc Vương Cốc": [
    "cups-14.jpg",
    "Sóng trắng vỗ vào chân ngai đá, người ngồi ngay ngắn một tay nâng cốc, tay kia cầm quyền trượng có phần đỉnh hình nụ hoa.",
  ],
  "Át Kiếm": [
    "swords-01.jpg",
    "Một chiếc vương miện bạc lơ lửng trên mũi kiếm giữa tầng mây, từ vành miện bên phải rủ xuống một cành cây mang trái xanh.",
  ],
  "2 Kiếm": [
    "swords-02.jpg",
    "Người mặc áo trắng bịt mắt ngồi bên bờ nước, hai tay bắt chéo trước ngực giữ hai thanh kiếm tách sang hai bên, góc trên bên phải có vầng trăng khuyết.",
  ],
  "3 Kiếm": [
    "swords-03.jpg",
    "Trong màn mưa xám xanh, một trái tim đỏ treo lơ lửng trên dãy núi xa, vài vết nứt từ tâm trái tim rẽ nhánh sang hai bên.",
  ],
  "4 Kiếm": [
    "swords-04.jpg",
    "Người mặc áo trắng chắp tay nằm ngửa trên phiến đá, ba thanh kiếm treo lơ lửng phía trên, thanh còn lại đặt ngang bên cạnh phiến đá.",
  ],
  "5 Kiếm": [
    "swords-05.jpg",
    "Người mặc áo trắng ở gần cúi người vươn tay, phía sau bên trái hai người quay lưng bước vào màn sương dày, dưới chân in bóng mờ nhạt.",
  ],
  "6 Kiếm": [
    "swords-06.jpg",
    "Trên con thuyền nhỏ, một người đứng chèo lái, một người ngồi cúi đầu, bóng sáu thanh kiếm nơi mũi thuyền chao đảo theo sóng nước.",
  ],
  "7 Kiếm": [
    "swords-07.jpg",
    "Người mặc áo trắng đi chân trần bước sang trái, vạt áo bay sang phải, trước lều vải phía sau có một làn khói bốc lên từ đống lửa.",
  ],
  "8 Kiếm": [
    "swords-08.jpg",
    "Người bịt mắt ngẩng đầu hướng về vầng mặt trời cam nhạt góc trên bên phải, mặt nước giữa hai thanh kiếm phía trước phản chiếu một vệt sáng.",
  ],
  "9 Kiếm": [
    "swords-09.jpg",
    "Người trên giường cúi đầu ôm mặt, phía sau chín thanh kiếm xếp dọc từ trên xuống trên bức tường tối, ngoài khung cửa sổ trăng đang tròn.",
  ],
  "10 Kiếm": [
    "swords-10.jpg",
    "Tấm áo choàng tối màu trùm lên bóng người nằm gục trên mặt đất, giữa núi xa ló ra nửa vầng mặt trời đỏ cam, ánh sáng yếu ớt hắt xuống vũng nước gần đó.",
  ],
  "Tiểu Đồng Kiếm": [
    "swords-11.jpg",
    "Người mặc áo trắng đứng bên mép vực hướng về bên phải, thanh kiếm trước mặt dựng thẳng lên, những lớp voan mỏng bay phấp phới sang trái.",
  ],
  "Kỵ Sĩ Kiếm": [
    "swords-12.jpg",
    "Con ngựa trắng lao thẳng về phía trước với hai chân trước chồm cao, áo choàng trắng của người cưỡi tung bay sang phía bên phải bức tranh.",
  ],
  "Hoàng Hậu Kiếm": [
    "swords-13.jpg",
    "Người ngồi trên ghế đá nghiêng mặt nhìn sang trái, bàn tay bên kia xòe ngửa lên trời, khăn trùm đầu cũng bay về hướng ấy.",
  ],
  "Quốc Vương Kiếm": [
    "swords-14.jpg",
    "Người đội vương miện ngồi chính diện ngay ngắn trên ghế đá, thanh kiếm dựng thẳng che ngay giữa khuôn mặt, dải voan trắng trên vai bay sang phải.",
  ],
  "Át Tiền": [
    "pentacles-01.jpg",
    "Người mặc áo choàng trắng nâng một đồng tiền vàng trong lòng bàn tay, khung cửa vòm tròn phía dưới đóng khung những luống ruộng nhấp nhô trong sương.",
  ],
  "2 Tiền": [
    "pentacles-02.jpg",
    "Người mặc áo choàng trắng đứng một chân trên tảng đá tròn, dải lụa trắng quấn quanh hai đồng tiền một cao một thấp đan thành hình số tám nằm ngang.",
  ],
  "3 Tiền": [
    "pentacles-03.jpg",
    "Dưới vòm đá, ba người vây quanh bản vẽ trải rộng: một người cầm bút, một người chỉ tay vào bản vẽ, người còn lại ôm cuộn giấy.",
  ],
  "4 Tiền": [
    "pentacles-04.jpg",
    "Người ngồi trên ngai đá khoanh tay ôm chặt một đồng tiền trước ngực, hai bàn chân trần mỗi chân đè lên một đồng tiền dựng đứng.",
  ],
  "5 Tiền": [
    "pentacles-05.jpg",
    "Hai người cúi đầu bước đi giữa nền tuyết, khung cửa sổ vòm nhọn cao vút bên cạnh có năm họa tiết ngôi sao tỏa ánh sáng vàng ấm.",
  ],
  "6 Tiền": [
    "pentacles-06.jpg",
    "Người mặc áo choàng trắng một tay cầm chiếc cân hai đĩa ngang bằng, dưới đầu ngón tay kia hai đồng tiền nhỏ đang rơi xuống lòng bàn tay xòe ra bên trái.",
  ],
  "7 Tiền": [
    "pentacles-07.jpg",
    "Người mặc áo choàng trắng chắp hai tay tựa lên cán cuốc, cúi đầu nhìn bảy đồng tiền nằm giữa giàn dây leo.",
  ],
  "8 Tiền": [
    "pentacles-08.jpg",
    "Người trước bàn đá giơ chiếc búa nhỏ, mũi đục đặt vào tâm đồng tiền, trên cột gỗ bên phải xếp dọc bảy đồng tiền.",
  ],
  "9 Tiền": [
    "pentacles-09.jpg",
    "Người mặc áo choàng trắng một tay vịn cột đá quấn đầy dây nho, trên bàn tay kia đậu một chú chim mỏ cong.",
  ],
  "10 Tiền": [
    "pentacles-10.jpg",
    "Trước khung cửa vòm tròn, đứa trẻ đưa tay chạm mũi một chú chó trắng, chú chó trắng khác cuộn mình bên vạt áo.",
  ],
  "Tiểu Đồng Tiền": [
    "pentacles-11.jpg",
    "Người đeo túi vải giơ đồng tiền lên ngang tầm mắt, dưới chân những hàng mầm xanh trải dài tít tắp vào màn sương.",
  ],
  "Kỵ Sĩ Tiền": [
    "pentacles-12.jpg",
    "Con ngựa đen đặt bốn vó trên mảnh đất mới cày, người trên lưng ngựa hướng mặt sang phải, một tay nâng một đồng tiền.",
  ],
  "Hoàng Hậu Tiền": [
    "pentacles-13.jpg",
    "Người đội vòng lá đặt hai tay giữ đồng tiền trên đầu gối, một chú thỏ trắng ngồi cạnh vạt áo ngước đầu nhìn lên.",
  ],
  "Quốc Vương Tiền": [
    "pentacles-14.jpg",
    "Dây nho buông dọc hai bên ghế đá, người đội vương miện một tay nắm quyền trượng đầu tròn, tay kia đặt lên đồng tiền.",
  ],
};

// The local signing key lives only for this page's lifetime. Neither the key nor
// the seed accompanies the public commitment sent back to the UI by prepare().
let localKey;
let requestId = 0;
const checkFailed = () => Error("Xác thực ván bài thất bại, các số bạn chọn vẫn được giữ nguyên.");
const expired = () => Error("Bộ bài này đã quá 1 giờ, vui lòng xáo lại.");

function layout(spread) {
  if (typeof spread !== "string" || !Object.hasOwn(SPREADS, spread)) {
    throw Error("Vui lòng chọn một trải bài hợp lệ.");
  }
  const [spread_name, raw] = SPREADS[spread];
  const rows = raw.split("|").map((s) => s.split(","));
  return { spread, spread_name, rows, positions: rows.map((row) => row[0]) };
}

function timeFactor(stamp) {
  const hour = (Math.floor(stamp / 3600) + 8) % 24;
  return hour < 6 || hour >= 18 ? "night" : hour < 12 ? "morning" : "afternoon";
}

async function localSeed(session) {
  if (!crypto.subtle) throw Error("Vui lòng xáo bài qua kết nối an toàn (HTTPS) hoặc localhost.");
  localKey ??= crypto.subtle.generateKey(
    { name: "HMAC", hash: "SHA-256", length: 256 },
    false,
    ["sign"],
  );
  return BigInt(
    "0x" +
      hex(
        await crypto.subtle.sign("HMAC", await localKey, enc.encode(session)),
      ),
  );
}

async function deal({ spread, spread_name, positions }, seed, time_factor) {
  const rng = pythonRandom(seed);
  const deck = CARDS.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = rng.below(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const cards = deck.map((c) => [c, rng.float() < 0.5 ? "Xuôi" : "Ngược"]);
  // Field order matches the original pick-v1 sort_keys=True commitment.
  const receipt = {
    count: positions.length,
    mode: "pick-v1",
    positions,
    size: 78,
    spread,
    spread_name,
    time_factor,
  };
  receipt.commitment = await digest(
    JSON.stringify([receipt, seed.toString(), cards]),
  );
  return { receipt, cards };
}

function autoDeal({ rows }, seed) {
  const rng = pythonRandom(seed),
    deck = CARDS.slice();
  return rows.map((row) => [
    deck.splice(Math.floor(rng.float() * deck.length), 1)[0],
    rng.float() < (row[2] === "1" ? 0.7 : 0.6) ? "Xuôi" : "Ngược",
  ]);
}

function decorate(positions, chosen) {
  return chosen.map(([card, orientation], i) => ({
    position: positions[i],
    card,
    orientation,
    is_major: CARDS.indexOf(card) < 22,
    image: {
      original_url: "deck/" + ART[card][0],
      description: ART[card][1],
      rotation_degrees: orientation === "Ngược" ? 180 : 0,
    },
  }));
}

// Null indicates an unavailable API (including plain static preview servers).
// Never replace an accepted response that failed a consistency check.
async function call(name, args) {
  if (
    globalThis.location?.protocol === "file:" ||
    globalThis.navigator?.onLine === false
  )
    return null;
  const id = ++requestId;
  const ctrl = new AbortController();
  const deadline = setTimeout(
    () => ctrl.abort(),
    name === "reveal" ? 9000 : 3000,
  );
  let body;
  try {
    const response = await fetch("/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      signal: ctrl.signal,
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      body: JSON.stringify({
        jsonrpc: "2.0",
        id,
        method: "tools/call",
        params: { name: "tarot_" + name, arguments: args },
      }),
    });
    if (!response.ok) return null;
    body = await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(deadline);
  }
  if (body?.result?.isError || body?.error) {
    const message = body.error?.message || body.result.content?.[0]?.text || "";
    if (/expired/i.test(message)) throw expired();
    if (/mismatch|invalid session/i.test(message)) throw checkFailed();
    throw Error("Dịch vụ tạm thời không thể xử lý, vui lòng thử lại sau.");
  }
  const data = body?.result?.structuredContent;
  if (!data) return null;
  if (body.id !== id || body.jsonrpc !== "2.0") throw checkFailed();
  return data;
}

function validateRemote(data, spread, expected) {
  if (
    data.spread !== spread ||
    data.deck !== "deck-v0.1" ||
    !["morning", "afternoon", "night"].includes(data.time_factor) ||
    !Array.isArray(data.cards) ||
    data.cards.length !== expected.length ||
    !data.cards.every(
      (c, i) =>
        c?.position === expected[i].position &&
        c.card === expected[i].card &&
        c.orientation === expected[i].orientation,
    )
  ) {
    throw checkFailed();
  }
}

function remoteSeed(data) {
  if (typeof data.seed !== "string" || !/^[0-9]{1,78}$/.test(data.seed))
    throw checkFailed();
  return BigInt(data.seed);
}

export async function prepare(spread) {
  const setup = layout(spread);
  const remote = await call("prepare", { spread });
  if (remote) {
    checkPrepared(remote, setup);
    return remote;
  }
  const stamp = Math.floor(Date.now() / 1000);
  const session = [spread, stamp, random()].join(".");
  const { receipt } = await deal(
    setup,
    await localSeed(session),
    timeFactor(stamp),
  );
  return { ...receipt, session, expires_in_seconds: 3600, local: true };
}

function checkPrepared(p, setup) {
  if (
    p.spread !== setup.spread ||
    p.mode !== "pick-v1" ||
    p.size !== 78 ||
    p.count !== setup.positions.length ||
    !/^[a-z]+\.[0-9]{10}\.[a-f0-9]{32}$/.test(p.session) ||
    p.session.split(".")[0] !== setup.spread ||
    !/^[a-f0-9]{64}$/.test(p.commitment) ||
    "seed" in p ||
    "cards" in p ||
    JSON.stringify(p.positions) !== JSON.stringify(setup.positions) ||
    timeFactor(Number(p.session.split(".")[1])) !== p.time_factor
  )
    throw checkFailed();
}

export async function reveal(prepared, picks) {
  const setup = layout(prepared?.spread);
  checkPrepared(prepared, setup);
  if (
    !Array.isArray(picks) ||
    picks.length !== setup.positions.length ||
    new Set(picks).size !== picks.length ||
    Array.from(picks).some((n) => !Number.isInteger(n) || n < 1 || n > 78)
  ) {
    throw Error(
      "Hãy chọn " + setup.positions.length + " số không trùng nhau từ 1 đến 78.",
    );
  }
  const { session, commitment, time_factor, local } = prepared;
  const slots = picks.slice();
  if (
    local &&
    Math.floor(Date.now() / 1000) - Number(session.split(".")[1]) > 3600
  )
    throw expired();
  const remote = local
    ? null
    : await call("reveal", { session, commitment, picks: slots });
  if (!local && !remote)
    throw Error("Tạm thời không thể lật bài. Hãy khôi phục kết nối rồi thử lại, các số bạn chọn vẫn được giữ nguyên.");
  const seed = local ? await localSeed(session) : remoteSeed(remote);
  const { receipt, cards } = await deal(setup, seed, time_factor);
  if (receipt.commitment !== commitment) throw checkFailed();
  const chosen = decorate(
    setup.positions,
    slots.map((n) => cards[n - 1]),
  );
  if (remote) {
    if (
      remote.mode !== "pick-v1" ||
      remote.commitment !== commitment ||
      remote.time_factor !== time_factor ||
      JSON.stringify(remote.picks) !== JSON.stringify(slots)
    )
      throw checkFailed();
    validateRemote(remote, setup.spread, chosen);
  }
  return {
    ...receipt,
    picks: slots,
    seed: seed.toString(),
    deck: "deck-v0.1",
    cards: chosen,
    ...(local ? { local: true } : {}),
  };
}

export async function draw(spread) {
  const setup = layout(spread);
  const remote = await call("draw", { spread });
  const seed = remote ? remoteSeed(remote) : BigInt("0x" + random());
  const cards = decorate(setup.positions, autoDeal(setup, seed));
  if (remote) {
    if (remote.mode !== "uniform") throw checkFailed();
    validateRemote(remote, spread, cards);
  }
  return {
    spread,
    spread_name: setup.spread_name,
    time_factor: remote?.time_factor ?? timeFactor(Date.now() / 1000),
    mode: "uniform",
    seed: seed.toString(),
    deck: "deck-v0.1",
    cards,
    ...(remote ? {} : { local: true }),
  };
}

// v1 uses the stable deck-v0.1 artwork filenames, never the shuffled slots.
const cardById = new Map(CARDS.map(name => [ART[name][0].slice(0, -4), name]));

export function spreadHash(receipt) {
  const ids = receipt.cards.map(({card, orientation}) =>
    ART[card][0].slice(0, -4) + (orientation === "Ngược" ? "r" : "")
  );
  return "#v1/" + receipt.spread + "/" + ids.join(".");
}

export function readSpread(hash) {
  if (hash.length > 180) throw Error("Liên kết trải bài quá dài");
  const [version, spread, codes, extra] = hash.split("/");
  if (version !== "#v1" || !codes || extra !== undefined)
    throw Error("Định dạng liên kết trải bài không hợp lệ");
  const { spread_name, positions } = layout(spread);
  const seen = new Set();
  const chosen = codes.split(".").map(code => {
    const reversed = code.endsWith("r");
    const card = cardById.get(reversed ? code.slice(0, -1) : code);
    if (!card || seen.has(card)) throw Error("Lá bài không hợp lệ hoặc bị trùng lặp");
    seen.add(card);
    return [card, reversed ? "Ngược" : "Xuôi"];
  });
  if (chosen.length !== positions.length) throw Error("Số lượng lá bài không khớp với trải bài");
  return {spread, spread_name, mode: "snapshot", deck: "deck-v0.1",
          cards: decorate(positions, chosen)};
}
