// src/pages/EditorialPolicy.jsx
// Public "content & review policy" page. It supports E-E-A-T: it tells readers (and search engines) how the
// articles are written, reviewed and corrected. Keep the text truthful: only promise what the team really does.
import {Link} from 'react-router-dom'
import {Helmet} from 'react-helmet-async'

import Container from '../components/ui/Container'
import Section from '../components/ui/Section'
import Button from '../components/ui/Button'

import ROUTES from '../constants/routes'
import siteConfig from '../config/siteConfig'

import '../styles/article-content.css'

const TITLE = 'سياسة المحتوى والمراجعة'
const DESCRIPTION =
  'كيف تُكتب مقالات لحظات نفسية وتُراجَع وتُحدَّث وتُصحَّح، وحدود ما يقدمه المحتوى التوعوي.'

export default function EditorialPolicy() {
  const url = `${siteConfig.company.website}/editorial-policy`

  return (
    <>
      <Helmet>
        <title>{`${TITLE} | ${siteConfig.company.name}`}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={url} />
        <meta name="robots" content="index,follow" />
      </Helmet>

      <Section className="bg-gradient-to-b from-primary/5 to-surface pb-12 pt-32">
        <Container>
          <div className="mx-auto max-w-3xl">
            <h1 className="text-3xl font-bold text-content md:text-4xl">{TITLE}</h1>
            <p className="mt-4 leading-8 text-content-muted">{DESCRIPTION}</p>
          </div>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container>
          <div className="article-content mx-auto max-w-3xl">
            <h2>هدف المحتوى</h2>
            <p>
              مقالاتنا مكتوبة للتوعية العامة بالصحة النفسية، لتساعدك على فهم ما تمر به وعلى معرفة
              متى يكون طلب المساعدة خطوة مناسبة. المقال لا يقدّم تشخيصًا ولا خطة علاج، ولا يحل
              محل تقييم مختص مؤهل يعرف حالتك.
            </p>

            <h2>من يكتب المقالات</h2>
            <p>
              تُكتب المقالات باسم فريق لحظات نفسية. لا ننسب المحتوى إلى أسماء أو مؤهلات غير
              حقيقية، ولا نذكر خبرات أو نتائج لا نستطيع إثباتها.
            </p>

            <h2>كيف نراجع المحتوى</h2>
            <p>
              قبل نشر أي مقال يراجعه فريق لحظات نفسية مراجعة تحريرية تشمل: وضوح المعلومة وسلامة
              صياغتها، وخلو المقال من التشخيص ومن الوعود بنتائج، ووجود تنبيه واضح وتوجيه لطلب
              المساعدة عند الحاجة. يظهر أعلى المقال اسم من راجعه وتاريخ المراجعة.
            </p>
            <p>
              <strong>المراجعة التحريرية لا تحل محل تقييم أخصائي لحالتك.</strong> وحين يراجع مقالًا
              أخصائي نفسي مرخّص نذكر اسمه صراحةً بدل اسم الفريق.
            </p>

            <h2>المصادر والدقة</h2>
            <p>
              نتجنب الأرقام والادعاءات التي لا نستطيع الاستناد فيها إلى مصدر موثوق. حين يوجد مصدر
              للاستزادة نذكره في آخر المقال، وغالبًا من جهات صحية معروفة مثل منظمة الصحة العالمية
              والمعهد الوطني الأمريكي للصحة النفسية.
            </p>

            <h2>ما لا نفعله في المقالات</h2>
            <ul>
              <li>لا نقدّم تشخيصًا لحالة بعينها.</li>
              <li>لا نذكر أسماء أدوية أو جرعات.</li>
              <li>لا نعد بالشفاء أو بنتائج مضمونة.</li>
              <li>لا نتناول وسائل إيذاء النفس.</li>
            </ul>

            <h2>التحديث والتصحيح</h2>
            <p>
              نراجع المقالات دوريًا ونحدّث تاريخ التعديل عند أي تغيير جوهري. إن لاحظت خطأ أو
              معلومة تحتاج إلى تصحيح فراسلنا عبر صفحة التواصل وسننظر فيها.
            </p>

            <h2>في الحالات الطارئة</h2>
            <p>
              إن كنت أنت أو شخص قريب منك في خطر فوري أو تفكر في إيذاء نفسك، فتواصل مع خدمات
              الطوارئ في بلدك أو مع شخص تثق به الآن ولا تنتظر موعد جلسة.
            </p>
          </div>

          <div className="mx-auto mt-10 flex max-w-3xl flex-wrap gap-4">
            <Link to={ROUTES.BOOK}>
              <Button>احجز جلستك</Button>
            </Link>
            <Link to={ROUTES.CONTACT}>
              <Button variant="outline">تواصل معنا</Button>
            </Link>
          </div>
        </Container>
      </Section>
    </>
  )
}
